import { GMX_API_BASE, type Network } from '../lib/constants.js';

interface GmxMarket {
  name: string;
  marketToken: string;
  indexToken: string;
  longToken: string;
  shortToken: string;
  isListed: boolean;
  openInterestLong: string;
  openInterestShort: string;
  availableLiquidityLong: string;
  availableLiquidityShort: string;
  fundingRateLong: string;
  fundingRateShort: string;
  borrowingRateLong: string;
  borrowingRateShort: string;
  netRateLong: string;
  netRateShort: string;
}

interface MarketSummary {
  name: string;
  marketToken: string;
  longOI: string;
  shortOI: string;
  totalOI: string;
  oiImbalance: string;
  longFundingRatePerHour: string;
  shortFundingRatePerHour: string;
  availableLiquidityLong: string;
  availableLiquidityShort: string;
  network: string;
}

async function fetchMarkets(): Promise<GmxMarket[]> {
  const res = await fetch(`${GMX_API_BASE}/markets/info`);
  if (!res.ok) throw new Error(`GMX API error: ${res.status}`);
  const data = await res.json();
  const marketsObj = data.markets;
  return Object.values(marketsObj) as GmxMarket[];
}

function formatUsd(wei: string): string {
  const num = Number(BigInt(wei)) / 1e30;
  if (Math.abs(num) >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (Math.abs(num) >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  if (Math.abs(num) >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
  return `$${num.toFixed(2)}`;
}

function formatRate(wei: string): string {
  const rate = Number(BigInt(wei)) / 1e30;
  return `${(rate * 100).toFixed(4)}%`;
}

export async function getMarketsSummary(network: Network = 'mainnet'): Promise<MarketSummary[]> {
  if (network === 'sepolia') {
    return [{ name: 'N/A', marketToken: '', longOI: '$0', shortOI: '$0', totalOI: '$0', oiImbalance: 'N/A', longFundingRatePerHour: 'N/A', shortFundingRatePerHour: 'N/A', availableLiquidityLong: '$0', availableLiquidityShort: '$0', network: 'arbitrum-sepolia (GMX not deployed on testnet)' }];
  }

  const markets = await fetchMarkets();
  return markets
    .filter((m) => m.isListed)
    .map((m) => {
      const longOI = BigInt(m.openInterestLong || '0');
      const shortOI = BigInt(m.openInterestShort || '0');
      const totalOI = longOI + shortOI;
      const imbalance = totalOI > 0n
        ? Number((longOI - shortOI) * 10000n / totalOI) / 100
        : 0;

      return {
        name: m.name || 'Unknown',
        marketToken: m.marketToken,
        longOI: formatUsd(m.openInterestLong || '0'),
        shortOI: formatUsd(m.openInterestShort || '0'),
        totalOI: formatUsd(totalOI.toString()),
        oiImbalance: `${imbalance > 0 ? '+' : ''}${imbalance.toFixed(1)}% ${imbalance > 0 ? 'long' : 'short'}`,
        longFundingRatePerHour: formatRate(m.fundingRateLong || '0'),
        shortFundingRatePerHour: formatRate(m.fundingRateShort || '0'),
        availableLiquidityLong: formatUsd(m.availableLiquidityLong || '0'),
        availableLiquidityShort: formatUsd(m.availableLiquidityShort || '0'),
        network: 'arbitrum-one',
      };
    })
    .sort((a, b) => {
      const parse = (s: string) => {
        const n = parseFloat(s.replace('$', ''));
        if (s.endsWith('B')) return n * 1e9;
        if (s.endsWith('M')) return n * 1e6;
        if (s.endsWith('K')) return n * 1e3;
        return n;
      };
      return parse(b.totalOI) - parse(a.totalOI);
    });
}

export async function getFundingOpportunities(network: Network = 'mainnet'): Promise<object[]> {
  if (network === 'sepolia') {
    return [{ name: 'N/A', note: 'GMX is not deployed on Arbitrum Sepolia' }];
  }

  const markets = await fetchMarkets();
  return markets
    .filter((m) => m.isListed)
    .map((m) => {
      const longRate = Number(BigInt(m.fundingRateLong || '0')) / 1e30;
      const shortRate = Number(BigInt(m.fundingRateShort || '0')) / 1e30;
      const spread = Math.abs(longRate - shortRate);
      return {
        name: m.name || 'Unknown',
        longFundingPerHour: `${(longRate * 100).toFixed(6)}%`,
        shortFundingPerHour: `${(shortRate * 100).toFixed(6)}%`,
        spreadPerHour: `${(spread * 100).toFixed(6)}%`,
        signal: longRate > shortRate
          ? 'Longs paying shorts — short bias'
          : 'Shorts paying longs — long bias',
      };
    })
    .sort((a, b) => {
      const aSpread = parseFloat(a.spreadPerHour);
      const bSpread = parseFloat(b.spreadPerHour);
      return bSpread - aSpread;
    })
    .slice(0, 10);
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = args.includes('--sepolia') ? 'sepolia' as Network : 'mainnet' as Network;
  const action = args.find(a => !a.startsWith('--')) || 'summary';

  try {
    if (action === 'funding') {
      const result = await getFundingOpportunities(network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getMarketsSummary(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
