import { formatUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { RADIANT, RADIANT_POOL_ABI, ERC20_ABI, TOKEN_NAMES, type Network } from '../lib/constants.js';

interface RadiantReserve {
  asset: string;
  symbol: string;
  supplyAPY: string;
  borrowAPY: string;
  network: string;
  protocol: string;
}

interface RadiantUserPosition {
  address: string;
  totalCollateralETH: string;
  totalDebtETH: string;
  availableBorrowsETH: string;
  ltv: string;
  liquidationThreshold: string;
  healthFactor: string;
  network: string;
  protocol: string;
}

function rayToAPY(ray: bigint): string {
  const apy = Number(ray) / 1e27 * 100;
  return `${apy.toFixed(2)}%`;
}

export async function getRadiantReserves(network: Network = 'mainnet'): Promise<RadiantReserve[]> {
  if (network === 'sepolia') {
    return [{ asset: '', symbol: 'N/A', supplyAPY: 'N/A', borrowAPY: 'N/A', network: 'arbitrum-sepolia (Radiant not deployed on testnet)', protocol: 'radiant-v2' }];
  }

  const client = getClient(network);

  const reservesList = await client.readContract({
    address: RADIANT.LENDING_POOL as Address,
    abi: RADIANT_POOL_ABI,
    functionName: 'getReservesList',
  });

  const reserves = await Promise.all(
    (reservesList as string[]).map(async (asset) => {
      try {
        const [reserveData, symbol] = await Promise.all([
          client.readContract({
            address: RADIANT.LENDING_POOL as Address,
            abi: RADIANT_POOL_ABI,
            functionName: 'getReserveData',
            args: [asset as Address],
          }),
          client.readContract({
            address: asset as Address,
            abi: ERC20_ABI,
            functionName: 'symbol',
          }).catch(() => TOKEN_NAMES[asset] || asset.slice(0, 8)),
        ]);

        const data = reserveData as any;
        return {
          asset,
          symbol: symbol as string,
          supplyAPY: rayToAPY(BigInt(data.currentLiquidityRate)),
          borrowAPY: rayToAPY(BigInt(data.currentVariableBorrowRate)),
          network: 'arbitrum-one',
          protocol: 'radiant-v2',
        };
      } catch {
        return {
          asset,
          symbol: TOKEN_NAMES[asset] || asset.slice(0, 8),
          supplyAPY: 'N/A',
          borrowAPY: 'N/A',
          network: 'arbitrum-one',
          protocol: 'radiant-v2',
        };
      }
    })
  );

  return reserves;
}

export async function getRadiantUserPosition(address: string, network: Network = 'mainnet'): Promise<RadiantUserPosition> {
  if (network === 'sepolia') {
    return { address, totalCollateralETH: 'N/A', totalDebtETH: 'N/A', availableBorrowsETH: 'N/A', ltv: 'N/A', liquidationThreshold: 'N/A', healthFactor: 'N/A', network: 'arbitrum-sepolia (Radiant not deployed)', protocol: 'radiant-v2' };
  }

  const client = getClient(network);
  const data = await client.readContract({
    address: RADIANT.LENDING_POOL as Address,
    abi: RADIANT_POOL_ABI,
    functionName: 'getUserAccountData',
    args: [address as Address],
  });

  const totalCollateral = Number(data[0]) / 1e18;
  const totalDebt = Number(data[1]) / 1e18;
  const availableBorrows = Number(data[2]) / 1e18;
  const ltv = Number(data[4]) / 100;
  const liqThreshold = Number(data[3]) / 100;
  const hf = data[5] > 2n ** 200n ? 'Infinity' : (Number(data[5]) / 1e18).toFixed(2);

  return {
    address,
    totalCollateralETH: `${totalCollateral.toFixed(6)} ETH`,
    totalDebtETH: `${totalDebt.toFixed(6)} ETH`,
    availableBorrowsETH: `${availableBorrows.toFixed(6)} ETH`,
    ltv: `${ltv.toFixed(1)}%`,
    liquidationThreshold: `${liqThreshold.toFixed(1)}%`,
    healthFactor: hf,
    network: 'arbitrum-one',
    protocol: 'radiant-v2',
  };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const action = args.find(a => !a.startsWith('--') && !a.startsWith('0x')) || 'reserves';
  const address = args.find(a => a.startsWith('0x'));

  try {
    if (action === 'user') {
      if (!address) { console.error('Usage: tsx src/tools/radiant-lending.ts user <address> [--sepolia]'); process.exit(1); }
      const result = await getRadiantUserPosition(address, network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getRadiantReserves(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
