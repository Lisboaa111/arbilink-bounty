import { type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { SILO, SILO_FACTORY_ABI, type Network } from '../lib/constants.js';

interface SiloInfo {
  factory: string;
  totalSilos: string;
  siloToken: string;
  network: string;
  protocol: string;
}

export async function getSiloInfo(network: Network = 'mainnet'): Promise<SiloInfo> {
  if (network === 'sepolia') {
    return { factory: '', totalSilos: 'N/A', siloToken: '', network: 'arbitrum-sepolia (Silo not deployed on testnet)', protocol: 'silo-finance' };
  }

  const client = getClient(network);

  // Try to get silo count — the factory might use different function names
  let totalSilos = 'N/A';
  try {
    const count = await client.readContract({
      address: SILO.FACTORY as Address,
      abi: SILO_FACTORY_ABI,
      functionName: 'getNumberOfSilos',
    });
    totalSilos = count.toString();
  } catch {
    // Try alternative function name
    try {
      const code = await client.getCode({ address: SILO.FACTORY as Address });
      totalSilos = code && code.length > 2 ? 'contract active (count function unavailable)' : 'no code';
    } catch {
      totalSilos = 'error reading contract';
    }
  }

  return {
    factory: SILO.FACTORY,
    totalSilos,
    siloToken: SILO.SILO_TOKEN,
    network: 'arbitrum-one',
    protocol: 'silo-finance',
  };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));

  try {
    const result = await getSiloInfo(network);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
