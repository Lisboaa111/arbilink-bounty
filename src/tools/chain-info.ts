import { formatEther, formatGwei } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import type { Network } from '../lib/constants.js';

interface ChainInfo {
  chain: string;
  chainId: number;
  blockNumber: string;
  gasPrice: string;
  baseFee: string;
  latestBlockTimestamp: string;
  latestBlockTxCount: number;
}

export async function getChainInfo(network: Network = 'mainnet'): Promise<ChainInfo> {
  const client = getClient(network);
  const [blockNumber, gasPrice, block] = await Promise.all([
    client.getBlockNumber(),
    client.getGasPrice(),
    client.getBlock({ blockTag: 'latest' }),
  ]);

  const chainName = network === 'sepolia' ? 'Arbitrum Sepolia' : 'Arbitrum One';
  const chainId = network === 'sepolia' ? 421614 : 42161;

  return {
    chain: chainName,
    chainId,
    blockNumber: blockNumber.toString(),
    gasPrice: `${formatGwei(gasPrice)} gwei`,
    baseFee: block.baseFeePerGas ? `${formatGwei(block.baseFeePerGas)} gwei` : 'N/A',
    latestBlockTimestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
    latestBlockTxCount: block.transactions.length,
  };
}

export async function getGasEstimates(network: Network = 'mainnet'): Promise<object> {
  const client = getClient(network);
  const gasPrice = await client.getGasPrice();
  const gasPriceGwei = Number(formatGwei(gasPrice));

  return {
    network: network === 'sepolia' ? 'Arbitrum Sepolia (421614)' : 'Arbitrum One (42161)',
    currentGasPrice: `${gasPriceGwei.toFixed(4)} gwei`,
    estimatedCosts: {
      ethTransfer: `${formatEther(gasPrice * 21000n)} ETH`,
      erc20Transfer: `${formatEther(gasPrice * 65000n)} ETH`,
      uniswapSwap: `${formatEther(gasPrice * 200000n)} ETH`,
      contractDeploy: `${formatEther(gasPrice * 1500000n)} ETH`,
    },
    note: 'Arbitrum L2 gas is typically 10-100x cheaper than Ethereum L1',
  };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const action = args.find(a => !a.startsWith('--')) || 'info';

  try {
    if (action === 'gas') {
      const result = await getGasEstimates(network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getChainInfo(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
