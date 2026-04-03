import { formatUnits, parseUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { TOKEN_DECIMALS, TOKEN_NAMES, QUOTER_V2_ABI, getTokens, getUniswap, type Network } from '../lib/constants.js';

interface SwapQuote {
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  amountOut: string;
  effectivePrice: string;
  fee: string;
  gasEstimate: string;
  network: string;
}

export async function getSwapQuote(
  tokenIn: string,
  tokenOut: string,
  amountIn: string,
  network: Network = 'mainnet',
  feeTier?: number
): Promise<SwapQuote> {
  const client = getClient(network);
  const uniswap = getUniswap(network);
  const decimalsIn = TOKEN_DECIMALS[tokenIn] || 18;
  const decimalsOut = TOKEN_DECIMALS[tokenOut] || 18;
  const symbolIn = TOKEN_NAMES[tokenIn] || tokenIn.slice(0, 8);
  const symbolOut = TOKEN_NAMES[tokenOut] || tokenOut.slice(0, 8);
  const parsedAmountIn = parseUnits(amountIn, decimalsIn);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const fees = feeTier ? [feeTier] : [3000, 500, 10000, 100];

  for (const fee of fees) {
    try {
      const result = await client.simulateContract({
        address: uniswap.QUOTER_V2 as Address,
        abi: QUOTER_V2_ABI,
        functionName: 'quoteExactInputSingle',
        args: [{
          tokenIn: tokenIn as Address,
          tokenOut: tokenOut as Address,
          amountIn: parsedAmountIn,
          fee,
          sqrtPriceLimitX96: 0n,
        }],
      });

      const amountOut = result.result[0];
      const gasEstimate = result.result[3];
      const formattedOut = formatUnits(amountOut, decimalsOut);
      const inNum = parseFloat(amountIn);
      const outNum = parseFloat(formattedOut);
      const effectivePrice = inNum > 0 ? (outNum / inNum).toFixed(6) : '0';

      return {
        tokenIn: symbolIn,
        tokenOut: symbolOut,
        amountIn: `${amountIn} ${symbolIn}`,
        amountOut: `${formattedOut} ${symbolOut}`,
        effectivePrice: `1 ${symbolIn} = ${effectivePrice} ${symbolOut}`,
        fee: `${fee / 10000}%`,
        gasEstimate: gasEstimate.toString(),
        network: networkLabel,
      };
    } catch {
      continue;
    }
  }

  throw new Error(`No liquidity found for ${symbolIn} -> ${symbolOut} on ${networkLabel}`);
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const positional = args.filter(a => !a.startsWith('--'));
  const tokens = getTokens(network);

  const tokenIn = positional[0] || tokens.WETH;
  const tokenOut = positional[1] || tokens.USDC;
  const amount = positional[2] || '1';

  try {
    const result = await getSwapQuote(tokenIn, tokenOut, amount, network);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
