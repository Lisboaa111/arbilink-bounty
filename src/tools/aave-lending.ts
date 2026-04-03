import { formatUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { getAave, AAVE_DATA_PROVIDER_ABI, AAVE_POOL_ABI, type Network } from '../lib/constants.js';

interface ReserveInfo {
  symbol: string;
  asset: string;
  totalSupplied: string;
  totalBorrowed: string;
  supplyAPY: string;
  borrowAPY: string;
  utilizationRate: string;
  network: string;
}

interface UserPosition {
  address: string;
  totalCollateralUSD: string;
  totalDebtUSD: string;
  availableBorrowUSD: string;
  ltv: string;
  liquidationThreshold: string;
  healthFactor: string;
  network: string;
}

// Aave rates are in RAY (1e27) per second. Convert to APY.
function rayToAPY(ray: bigint): string {
  const rate = Number(ray) / 1e27;
  const apy = rate * 100; // Already annualized in Aave's getReserveData
  return `${apy.toFixed(2)}%`;
}

export async function getReserves(network: Network = 'mainnet'): Promise<ReserveInfo[]> {
  const client = getClient(network);
  const aave = getAave(network);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  // Get all reserve tokens
  const reserveTokens = await client.readContract({
    address: aave.POOL_DATA_PROVIDER as Address,
    abi: AAVE_DATA_PROVIDER_ABI,
    functionName: 'getAllReservesTokens',
  });

  // Fetch reserve data for each
  const reserves = await Promise.all(
    reserveTokens.map(async (token) => {
      try {
        const data = await client.readContract({
          address: aave.POOL_DATA_PROVIDER as Address,
          abi: AAVE_DATA_PROVIDER_ABI,
          functionName: 'getReserveData',
          args: [token.tokenAddress],
        });

        const totalSupplied = data[2]; // totalAToken
        const totalStableDebt = data[3];
        const totalVariableDebt = data[4];
        const liquidityRate = data[5]; // supply rate
        const variableBorrowRate = data[6];
        const totalBorrowed = totalStableDebt + totalVariableDebt;

        const utilization = totalSupplied > 0n
          ? Number(totalBorrowed * 10000n / totalSupplied) / 100
          : 0;

        return {
          symbol: token.symbol,
          asset: token.tokenAddress,
          totalSupplied: formatUnits(totalSupplied, 18),
          totalBorrowed: formatUnits(totalBorrowed, 18),
          supplyAPY: rayToAPY(liquidityRate),
          borrowAPY: rayToAPY(variableBorrowRate),
          utilizationRate: `${utilization.toFixed(1)}%`,
          network: networkLabel,
        };
      } catch {
        return {
          symbol: token.symbol,
          asset: token.tokenAddress,
          totalSupplied: 'N/A',
          totalBorrowed: 'N/A',
          supplyAPY: 'N/A',
          borrowAPY: 'N/A',
          utilizationRate: 'N/A',
          network: networkLabel,
        };
      }
    })
  );

  return reserves;
}

export async function getUserPosition(address: string, network: Network = 'mainnet'): Promise<UserPosition> {
  const client = getClient(network);
  const aave = getAave(network);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const data = await client.readContract({
    address: aave.POOL as Address,
    abi: AAVE_POOL_ABI,
    functionName: 'getUserAccountData',
    args: [address as Address],
  });

  // Values are in base currency (USD with 8 decimals in Aave V3)
  const totalCollateral = Number(data[0]) / 1e8;
  const totalDebt = Number(data[1]) / 1e8;
  const availableBorrow = Number(data[2]) / 1e8;
  const ltv = Number(data[4]) / 100;
  const liqThreshold = Number(data[3]) / 100;
  const healthFactor = data[5] > 2n ** 200n ? 'Infinity' : (Number(data[5]) / 1e18).toFixed(2);

  return {
    address,
    totalCollateralUSD: `$${totalCollateral.toFixed(2)}`,
    totalDebtUSD: `$${totalDebt.toFixed(2)}`,
    availableBorrowUSD: `$${availableBorrow.toFixed(2)}`,
    ltv: `${ltv.toFixed(1)}%`,
    liquidationThreshold: `${liqThreshold.toFixed(1)}%`,
    healthFactor,
    network: networkLabel,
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
      if (!address) {
        console.error('Usage: tsx src/tools/aave-lending.ts user <address> [--sepolia]');
        process.exit(1);
      }
      const result = await getUserPosition(address, network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getReserves(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
