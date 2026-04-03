import { type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { CHAINLINK_FEEDS, CHAINLINK_AGGREGATOR_ABI, type Network } from '../lib/constants.js';

interface PriceFeed {
  pair: string;
  price: string;
  decimals: number;
  updatedAt: string;
  feedAddress: string;
  network: string;
}

export async function getChainlinkPrice(pair: string, network: Network = 'mainnet'): Promise<PriceFeed> {
  if (network === 'sepolia') {
    return { pair, price: 'N/A', decimals: 0, updatedAt: 'N/A', feedAddress: '', network: 'arbitrum-sepolia (Chainlink feeds not published for Sepolia)' };
  }

  const feedAddress = CHAINLINK_FEEDS[pair];
  if (!feedAddress) {
    throw new Error(`Unknown feed: ${pair}. Available: ${Object.keys(CHAINLINK_FEEDS).join(', ')}`);
  }

  const client = getClient(network);

  const [roundData, decimals] = await Promise.all([
    client.readContract({
      address: feedAddress as Address,
      abi: CHAINLINK_AGGREGATOR_ABI,
      functionName: 'latestRoundData',
    }),
    client.readContract({
      address: feedAddress as Address,
      abi: CHAINLINK_AGGREGATOR_ABI,
      functionName: 'decimals',
    }),
  ]);

  const answer = roundData[1];
  const updatedAt = roundData[3];
  const price = Number(answer) / 10 ** decimals;

  return {
    pair,
    price: price.toFixed(decimals > 4 ? 4 : 2),
    decimals,
    updatedAt: new Date(Number(updatedAt) * 1000).toISOString(),
    feedAddress,
    network: 'arbitrum-one',
  };
}

export async function getAllChainlinkPrices(network: Network = 'mainnet'): Promise<PriceFeed[]> {
  if (network === 'sepolia') {
    return [{ pair: 'N/A', price: 'N/A', decimals: 0, updatedAt: 'N/A', feedAddress: '', network: 'arbitrum-sepolia (Chainlink feeds not published for Sepolia)' }];
  }

  const pairs = Object.keys(CHAINLINK_FEEDS);
  const results = await Promise.all(pairs.map(p => getChainlinkPrice(p, network).catch(() => ({
    pair: p, price: 'error', decimals: 0, updatedAt: 'N/A', feedAddress: CHAINLINK_FEEDS[p], network: 'arbitrum-one',
  }))));
  return results;
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const pair = args.find(a => !a.startsWith('--') && a.includes('/'));

  try {
    if (pair) {
      const result = await getChainlinkPrice(pair.toUpperCase(), network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getAllChainlinkPrices(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
