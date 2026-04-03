import { PENDLE_API_BASE, type Network } from '../lib/constants.js';
import { parseNetwork } from '../lib/client.js';

interface PendleMarket {
  name: string;
  address: string;
  expiry: string;
  ptAddress: string;
  ytAddress: string;
  impliedApy: string;
  underlyingApy: string;
  liquidity: string;
  network: string;
  protocol: string;
}

interface PendleAsset {
  name: string;
  address: string;
  type: string;
  network: string;
}

export async function getPendleMarkets(network: Network = 'mainnet'): Promise<PendleMarket[]> {
  if (network === 'sepolia') {
    return [{ name: 'N/A', address: '', expiry: '', ptAddress: '', ytAddress: '', impliedApy: 'N/A', underlyingApy: 'N/A', liquidity: 'N/A', network: 'arbitrum-sepolia (Pendle API is mainnet only)', protocol: 'pendle' }];
  }

  const chainId = 42161;
  let data: any;
  try {
    const res = await fetch(`${PENDLE_API_BASE}/v1/${chainId}/markets?order_by=name%3A1&skip=0&limit=50`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    return [{ name: 'N/A', address: '', expiry: '', ptAddress: '', ytAddress: '', impliedApy: 'N/A', underlyingApy: 'N/A', liquidity: 'N/A', network: 'arbitrum-one (Pendle API unreachable)', protocol: 'pendle' }];
  }
  const markets = data.results || data;

  return (markets as any[]).map((m: any) => ({
    name: m.proName || m.name || 'Unknown',
    address: m.address || '',
    expiry: m.expiry || '',
    ptAddress: m.pt?.address || '',
    ytAddress: m.yt?.address || '',
    impliedApy: m.impliedApy !== undefined ? `${(m.impliedApy * 100).toFixed(2)}%` : 'N/A',
    underlyingApy: m.underlyingApy !== undefined ? `${(m.underlyingApy * 100).toFixed(2)}%` : 'N/A',
    liquidity: m.liquidity?.usd !== undefined ? `$${(m.liquidity.usd / 1e6).toFixed(2)}M` : 'N/A',
    network: 'arbitrum-one',
    protocol: 'pendle',
  }));
}

export async function getPendleAssets(network: Network = 'mainnet'): Promise<PendleAsset[]> {
  if (network === 'sepolia') {
    return [{ name: 'N/A', address: '', type: 'N/A', network: 'arbitrum-sepolia (Pendle API is mainnet only)' }];
  }

  const chainId = 42161;
  const res = await fetch(`${PENDLE_API_BASE}/v1/${chainId}/assets/all`);
  if (!res.ok) throw new Error(`Pendle API error: ${res.status}`);
  const assets = await res.json();

  return (assets as any[]).slice(0, 30).map((a: any) => ({
    name: a.proSymbol || a.symbol || a.name || 'Unknown',
    address: a.address || '',
    type: a.type || 'unknown',
    network: 'arbitrum-one',
  }));
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const action = args.find(a => !a.startsWith('--')) || 'markets';

  try {
    if (action === 'assets') {
      const result = await getPendleAssets(network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getPendleMarkets(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
