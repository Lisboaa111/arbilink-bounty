import { parseUnits, formatUnits, maxUint256, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { getWalletClient, getWalletAddress, waitForTx } from '../lib/wallet.js';
import { recordTx, updateTx } from '../lib/history.js';
import {
  TOKEN_DECIMALS, TOKEN_NAMES, ERC20_WRITE_ABI, ERC20_ABI,
  getUniswap, getCamelot, UNISWAP_ROUTER_ABI, CAMELOT_ROUTER_WRITE_ABI, QUOTER_V2_ABI,
  type Network,
} from '../lib/constants.js';

interface SwapResult {
  action: string;
  protocol: string;
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  txHash: string;
  blockNumber: string;
  network: string;
}

async function ensureApproval(tokenAddress: string, spender: string, amount: bigint, network: Network) {
  const client = getClient(network);
  const wallet = getWalletClient(network);
  const owner = getWalletAddress();

  const allowance = await client.readContract({
    address: tokenAddress as Address,
    abi: ERC20_WRITE_ABI,
    functionName: 'allowance',
    args: [owner as Address, spender as Address],
  });

  if ((allowance as bigint) < amount) {
    const hash = await wallet.writeContract({
      address: tokenAddress as Address,
      abi: ERC20_WRITE_ABI,
      functionName: 'approve',
      args: [spender as Address, maxUint256],
    });
    await waitForTx(network, hash);
    recordTx({
      network: network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one',
      action: 'approve',
      protocol: 'erc20',
      params: { token: TOKEN_NAMES[tokenAddress] || tokenAddress, spender },
      txHash: hash,
      status: 'success',
    });
  }
}

export async function swapUniswap(
  tokenIn: string,
  tokenOut: string,
  amountIn: string,
  slippageBps: number = 100, // 1% default
  network: Network = 'mainnet'
): Promise<SwapResult> {
  const wallet = getWalletClient(network);
  const recipient = getWalletAddress();
  const uniswap = getUniswap(network);
  const client = getClient(network);
  const decimalsIn = TOKEN_DECIMALS[tokenIn] || 18;
  const symbolIn = TOKEN_NAMES[tokenIn] || tokenIn.slice(0, 8);
  const symbolOut = TOKEN_NAMES[tokenOut] || tokenOut.slice(0, 8);
  const parsedAmount = parseUnits(amountIn, decimalsIn);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  // Get quote first to set minimum output
  let amountOutMin = 0n;
  for (const fee of [3000, 500, 10000]) {
    try {
      const result = await client.simulateContract({
        address: uniswap.QUOTER_V2 as Address,
        abi: QUOTER_V2_ABI,
        functionName: 'quoteExactInputSingle',
        args: [{ tokenIn: tokenIn as Address, tokenOut: tokenOut as Address, amountIn: parsedAmount, fee, sqrtPriceLimitX96: 0n }],
      });
      const quoted = result.result[0];
      amountOutMin = quoted - (quoted * BigInt(slippageBps) / 10000n);
      // Use this fee tier
      await ensureApproval(tokenIn, uniswap.ROUTER, parsedAmount, network);

      const record = recordTx({
        network: networkLabel,
        action: 'swap',
        protocol: 'uniswap-v3',
        params: { tokenIn: symbolIn, tokenOut: symbolOut, amountIn, fee: String(fee) },
        txHash: '',
        status: 'pending',
      });

      const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800); // 30 min
      const hash = await wallet.writeContract({
        address: uniswap.ROUTER as Address,
        abi: UNISWAP_ROUTER_ABI,
        functionName: 'exactInputSingle',
        args: [{
          tokenIn: tokenIn as Address,
          tokenOut: tokenOut as Address,
          fee,
          recipient: recipient as Address,
          deadline,
          amountIn: parsedAmount,
          amountOutMinimum: amountOutMin,
          sqrtPriceLimitX96: 0n,
        }],
      });

      const receipt = await waitForTx(network, hash);
      updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

      return {
        action: 'swap',
        protocol: 'uniswap-v3',
        tokenIn: symbolIn,
        tokenOut: symbolOut,
        amountIn: `${amountIn} ${symbolIn}`,
        txHash: hash,
        blockNumber: receipt.blockNumber.toString(),
        network: networkLabel,
      };
    } catch {
      continue;
    }
  }
  throw new Error(`No liquidity for ${symbolIn} -> ${symbolOut} on Uniswap V3`);
}

export async function swapCamelot(
  tokenIn: string,
  tokenOut: string,
  amountIn: string,
  slippageBps: number = 200, // 2% default for Camelot
  network: Network = 'mainnet'
): Promise<SwapResult> {
  const wallet = getWalletClient(network);
  const recipient = getWalletAddress();
  const camelot = getCamelot(network);
  const client = getClient(network);
  const decimalsIn = TOKEN_DECIMALS[tokenIn] || 18;
  const decimalsOut = TOKEN_DECIMALS[tokenOut] || 18;
  const symbolIn = TOKEN_NAMES[tokenIn] || tokenIn.slice(0, 8);
  const symbolOut = TOKEN_NAMES[tokenOut] || tokenOut.slice(0, 8);
  const parsedAmount = parseUnits(amountIn, decimalsIn);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  // Get quote
  const { CAMELOT_ROUTER_ABI } = await import('../lib/constants.js');
  const amounts = await client.readContract({
    address: camelot.ROUTER_V2 as Address,
    abi: CAMELOT_ROUTER_ABI,
    functionName: 'getAmountsOut',
    args: [parsedAmount, [tokenIn as Address, tokenOut as Address]],
  });
  const expectedOut = amounts[amounts.length - 1];
  const amountOutMin = expectedOut - (expectedOut * BigInt(slippageBps) / 10000n);

  await ensureApproval(tokenIn, camelot.ROUTER_V2, parsedAmount, network);

  const record = recordTx({
    network: networkLabel,
    action: 'swap',
    protocol: 'camelot-v2',
    params: { tokenIn: symbolIn, tokenOut: symbolOut, amountIn },
    txHash: '',
    status: 'pending',
  });

  const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800);
  const hash = await wallet.writeContract({
    address: camelot.ROUTER_V2 as Address,
    abi: CAMELOT_ROUTER_WRITE_ABI,
    functionName: 'swapExactTokensForTokensSupportingFeeOnTransferTokens',
    args: [
      parsedAmount,
      amountOutMin,
      [tokenIn as Address, tokenOut as Address],
      recipient as Address,
      '0x0000000000000000000000000000000000000000' as Address, // no referrer
      deadline,
    ],
  });

  const receipt = await waitForTx(network, hash);
  updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

  return {
    action: 'swap',
    protocol: 'camelot-v2',
    tokenIn: symbolIn,
    tokenOut: symbolOut,
    amountIn: `${amountIn} ${symbolIn}`,
    txHash: hash,
    blockNumber: receipt.blockNumber.toString(),
    network: networkLabel,
  };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const positional = args.filter(a => !a.startsWith('--'));
  const dex = positional[0]; // 'uniswap' or 'camelot'
  const tokenIn = positional[1];
  const tokenOut = positional[2];
  const amount = positional[3];

  if (!dex || !tokenIn || !tokenOut || !amount) {
    console.error('Usage:');
    console.error('  tsx src/tools/swap-execute.ts uniswap <tokenIn> <tokenOut> <amount> [--sepolia]');
    console.error('  tsx src/tools/swap-execute.ts camelot <tokenIn> <tokenOut> <amount> [--sepolia]');
    process.exit(1);
  }

  try {
    if (dex === 'camelot') {
      const result = await swapCamelot(tokenIn, tokenOut, amount, 200, network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await swapUniswap(tokenIn, tokenOut, amount, 100, network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
