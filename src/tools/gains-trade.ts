import { formatUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { GAINS, SEPOLIA_GAINS, ERC20_ABI, type Network } from '../lib/constants.js';

interface GainsInfo {
  gnsToken: string;
  totalSupply: string;
  diamondContract: string;
  diamondHasCode: boolean;
  network: string;
  protocol: string;
}

export async function getGainsInfo(network: Network = 'mainnet'): Promise<GainsInfo> {
  const client = getClient(network);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  if (network === 'sepolia') {
    // Check if diamond contract exists on Sepolia
    const code = await client.getCode({ address: SEPOLIA_GAINS.DIAMOND as Address });
    const hasCode = code !== undefined && code !== '0x' && code.length > 2;
    return {
      gnsToken: 'N/A (testnet)',
      totalSupply: 'N/A',
      diamondContract: SEPOLIA_GAINS.DIAMOND,
      diamondHasCode: hasCode,
      network: networkLabel,
      protocol: 'gains-network',
    };
  }

  const [totalSupply, symbol] = await Promise.all([
    client.readContract({
      address: GAINS.GNS_TOKEN as Address,
      abi: [{ inputs: [], name: 'totalSupply', outputs: [{ name: '', type: 'uint256' }], stateMutability: 'view', type: 'function' }] as const,
      functionName: 'totalSupply',
    }),
    client.readContract({
      address: GAINS.GNS_TOKEN as Address,
      abi: ERC20_ABI,
      functionName: 'symbol',
    }),
  ]);

  return {
    gnsToken: GAINS.GNS_TOKEN,
    totalSupply: `${formatUnits(totalSupply as bigint, 18)} ${symbol}`,
    diamondContract: 'see docs.gains.trade',
    diamondHasCode: true,
    network: networkLabel,
    protocol: 'gains-network',
  };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));

  try {
    const result = await getGainsInfo(network);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
