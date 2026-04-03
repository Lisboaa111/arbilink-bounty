import { formatUnits, parseUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { TOKEN_DECIMALS, TOKEN_NAMES, QUOTER_V2_ABI, getTokens, getUniswap, type Network } from '../lib/constants.js';

interface TokenPrice {
  symbol: string;
  address: string;
  priceUsd: string;
  source: string;
  network: string;
}

export async function getTokenPrice(tokenAddress: string, network: Network = 'mainnet'): Promise<TokenPrice> {
  const client = getClient(network);
  const tokens = getTokens(network);
  const uniswap = getUniswap(network);
  const symbol = TOKEN_NAMES[tokenAddress] || tokenAddress.slice(0, 8);
  const decimals = TOKEN_DECIMALS[tokenAddress] || 18;
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  // If it's USDC itself, price is $1
  if (tokenAddress.toLowerCase() === tokens.USDC.toLowerCase()) {
    return { symbol: 'USDC', address: tokenAddress, priceUsd: '1.00', source: 'fixed', network: networkLabel };
  }

  const amountIn = parseUnits('1', decimals);
  for (const fee of [3000, 500, 10000]) {
    try {
      const result = await client.simulateContract({
        address: uniswap.QUOTER_V2 as Address,
        abi: QUOTER_V2_ABI,
        functionName: 'quoteExactInputSingle',
        args: [{
          tokenIn: tokenAddress as Address,
          tokenOut: tokens.USDC as Address,
          amountIn,
          fee,
          sqrtPriceLimitX96: 0n,
        }],
      });

      const amountOut = result.result[0];
      const usdcDecimals = TOKEN_DECIMALS[tokens.USDC] || 6;
      const priceUsd = formatUnits(amountOut, usdcDecimals);
      return { symbol, address: tokenAddress, priceUsd, source: `uniswap-v3-${fee}`, network: networkLabel };
    } catch {
      continue;
    }
  }

  return { symbol, address: tokenAddress, priceUsd: 'N/A', source: 'no-liquidity', network: networkLabel };
}

export async function getAllPrices(network: Network = 'mainnet'): Promise<TokenPrice[]> {
  const tokens = getTokens(network);
  const tokenList = network === 'sepolia'
    ? [tokens.WETH]  // Sepolia: only WETH has potential liquidity against USDC
    : [tokens.WETH, (tokens as any).WBTC, (tokens as any).ARB, (tokens as any).GMX, (tokens as any).LINK, (tokens as any).UNI].filter(Boolean);

  const results = await Promise.all(tokenList.map(t => getTokenPrice(t, network)));
  return results;
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const token = args.find(a => a.startsWith('0x'));

  try {
    if (token) {
      const result = await getTokenPrice(token, network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await getAllPrices(network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
