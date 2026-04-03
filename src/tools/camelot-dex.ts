import { formatUnits, parseUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { getCamelot, getTokens, TOKEN_DECIMALS, TOKEN_NAMES, CAMELOT_FACTORY_ABI, CAMELOT_ROUTER_ABI, type Network } from '../lib/constants.js';

interface PoolInfo {
  totalPools: string;
  network: string;
  protocol: string;
}

interface CamelotQuote {
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  amountOut: string;
  effectivePrice: string;
  protocol: string;
  network: string;
}

export async function getPoolCount(network: Network = 'mainnet'): Promise<PoolInfo> {
  const client = getClient(network);
  const camelot = getCamelot(network);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const count = await client.readContract({
    address: camelot.FACTORY_V2 as Address,
    abi: CAMELOT_FACTORY_ABI,
    functionName: 'allPairsLength',
  });

  return {
    totalPools: count.toString(),
    network: networkLabel,
    protocol: 'Camelot V2',
  };
}

export async function getCamelotQuote(
  tokenIn: string,
  tokenOut: string,
  amountIn: string,
  network: Network = 'mainnet'
): Promise<CamelotQuote> {
  const client = getClient(network);
  const camelot = getCamelot(network);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const decimalsIn = TOKEN_DECIMALS[tokenIn] || 18;
  const decimalsOut = TOKEN_DECIMALS[tokenOut] || 18;
  const symbolIn = TOKEN_NAMES[tokenIn] || tokenIn.slice(0, 8);
  const symbolOut = TOKEN_NAMES[tokenOut] || tokenOut.slice(0, 8);
  const parsedAmount = parseUnits(amountIn, decimalsIn);

  const amounts = await client.readContract({
    address: camelot.ROUTER_V2 as Address,
    abi: CAMELOT_ROUTER_ABI,
    functionName: 'getAmountsOut',
    args: [parsedAmount, [tokenIn as Address, tokenOut as Address]],
  });

  const amountOut = amounts[amounts.length - 1];
  const formattedOut = formatUnits(amountOut, decimalsOut);
  const inNum = parseFloat(amountIn);
  const outNum = parseFloat(formattedOut);
  const price = inNum > 0 ? (outNum / inNum).toFixed(6) : '0';

  return {
    tokenIn: symbolIn,
    tokenOut: symbolOut,
    amountIn: `${amountIn} ${symbolIn}`,
    amountOut: `${formattedOut} ${symbolOut}`,
    effectivePrice: `1 ${symbolIn} = ${price} ${symbolOut}`,
    protocol: 'Camelot V2',
    network: networkLabel,
  };
}

export async function getPairAddress(
  tokenA: string,
  tokenB: string,
  network: Network = 'mainnet'
): Promise<{ pair: string; exists: boolean; network: string }> {
  const client = getClient(network);
  const camelot = getCamelot(network);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const pair = await client.readContract({
    address: camelot.FACTORY_V2 as Address,
    abi: CAMELOT_FACTORY_ABI,
    functionName: 'getPair',
    args: [tokenA as Address, tokenB as Address],
  });

  const exists = pair !== '0x0000000000000000000000000000000000000000';
  return { pair, exists, network: networkLabel };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const action = args.find(a => !a.startsWith('--') && !a.startsWith('0x')) || 'pools';
  const positional = args.filter(a => !a.startsWith('--') && a.startsWith('0x'));

  try {
    if (action === 'quote') {
      const tokens = getTokens(network);
      const tokenIn = positional[0] || tokens.WETH;
      const tokenOut = positional[1] || tokens.USDC;
      const amount = args.find(a => !a.startsWith('--') && !a.startsWith('0x') && a !== 'quote') || '1';
      const result = await getCamelotQuote(tokenIn, tokenOut, amount, network);
      console.log(JSON.stringify(result, null, 2));
    } else if (action === 'pair') {
      if (positional.length < 2) {
        console.error('Usage: tsx src/tools/camelot-dex.ts pair <tokenA> <tokenB> [--sepolia]');
        process.exit(1);
      }
      const result = await getPairAddress(positional[0], positional[1], network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getPoolCount(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
