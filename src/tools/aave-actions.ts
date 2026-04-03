import { parseUnits, maxUint256, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { getWalletClient, getWalletAddress, waitForTx } from '../lib/wallet.js';
import { recordTx, updateTx } from '../lib/history.js';
import {
  TOKEN_DECIMALS, TOKEN_NAMES, ERC20_WRITE_ABI,
  getAave, AAVE_POOL_WRITE_ABI, type Network,
} from '../lib/constants.js';

interface AaveActionResult {
  action: string;
  protocol: string;
  asset: string;
  amount: string;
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
      params: { token: TOKEN_NAMES[tokenAddress] || tokenAddress, spender: 'aave-v3-pool' },
      txHash: hash,
      status: 'success',
    });
  }
}

export async function aaveSupply(
  asset: string,
  amount: string,
  network: Network = 'mainnet'
): Promise<AaveActionResult> {
  const wallet = getWalletClient(network);
  const aave = getAave(network);
  const onBehalfOf = getWalletAddress();
  const decimals = TOKEN_DECIMALS[asset] || 18;
  const symbol = TOKEN_NAMES[asset] || asset.slice(0, 8);
  const parsedAmount = parseUnits(amount, decimals);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  await ensureApproval(asset, aave.POOL, parsedAmount, network);

  const record = recordTx({
    network: networkLabel, action: 'supply', protocol: 'aave-v3',
    params: { asset: symbol, amount }, txHash: '', status: 'pending',
  });

  const hash = await wallet.writeContract({
    address: aave.POOL as Address,
    abi: AAVE_POOL_WRITE_ABI,
    functionName: 'supply',
    args: [asset as Address, parsedAmount, onBehalfOf as Address, 0],
  });

  const receipt = await waitForTx(network, hash);
  updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

  return { action: 'supply', protocol: 'aave-v3', asset: symbol, amount: `${amount} ${symbol}`, txHash: hash, blockNumber: receipt.blockNumber.toString(), network: networkLabel };
}

export async function aaveWithdraw(
  asset: string,
  amount: string, // use 'max' for full withdrawal
  network: Network = 'mainnet'
): Promise<AaveActionResult> {
  const wallet = getWalletClient(network);
  const aave = getAave(network);
  const to = getWalletAddress();
  const decimals = TOKEN_DECIMALS[asset] || 18;
  const symbol = TOKEN_NAMES[asset] || asset.slice(0, 8);
  const parsedAmount = amount === 'max' ? maxUint256 : parseUnits(amount, decimals);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const record = recordTx({
    network: networkLabel, action: 'withdraw', protocol: 'aave-v3',
    params: { asset: symbol, amount }, txHash: '', status: 'pending',
  });

  const hash = await wallet.writeContract({
    address: aave.POOL as Address,
    abi: AAVE_POOL_WRITE_ABI,
    functionName: 'withdraw',
    args: [asset as Address, parsedAmount, to as Address],
  });

  const receipt = await waitForTx(network, hash);
  updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

  return { action: 'withdraw', protocol: 'aave-v3', asset: symbol, amount: `${amount} ${symbol}`, txHash: hash, blockNumber: receipt.blockNumber.toString(), network: networkLabel };
}

export async function aaveBorrow(
  asset: string,
  amount: string,
  network: Network = 'mainnet'
): Promise<AaveActionResult> {
  const wallet = getWalletClient(network);
  const aave = getAave(network);
  const onBehalfOf = getWalletAddress();
  const decimals = TOKEN_DECIMALS[asset] || 18;
  const symbol = TOKEN_NAMES[asset] || asset.slice(0, 8);
  const parsedAmount = parseUnits(amount, decimals);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const record = recordTx({
    network: networkLabel, action: 'borrow', protocol: 'aave-v3',
    params: { asset: symbol, amount }, txHash: '', status: 'pending',
  });

  // interestRateMode: 2 = variable rate
  const hash = await wallet.writeContract({
    address: aave.POOL as Address,
    abi: AAVE_POOL_WRITE_ABI,
    functionName: 'borrow',
    args: [asset as Address, parsedAmount, 2n, 0, onBehalfOf as Address],
  });

  const receipt = await waitForTx(network, hash);
  updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

  return { action: 'borrow', protocol: 'aave-v3', asset: symbol, amount: `${amount} ${symbol}`, txHash: hash, blockNumber: receipt.blockNumber.toString(), network: networkLabel };
}

export async function aaveRepay(
  asset: string,
  amount: string, // use 'max' for full repayment
  network: Network = 'mainnet'
): Promise<AaveActionResult> {
  const wallet = getWalletClient(network);
  const aave = getAave(network);
  const onBehalfOf = getWalletAddress();
  const decimals = TOKEN_DECIMALS[asset] || 18;
  const symbol = TOKEN_NAMES[asset] || asset.slice(0, 8);
  const parsedAmount = amount === 'max' ? maxUint256 : parseUnits(amount, decimals);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  if (amount !== 'max') {
    await ensureApproval(asset, aave.POOL, parsedAmount, network);
  }

  const record = recordTx({
    network: networkLabel, action: 'repay', protocol: 'aave-v3',
    params: { asset: symbol, amount }, txHash: '', status: 'pending',
  });

  const hash = await wallet.writeContract({
    address: aave.POOL as Address,
    abi: AAVE_POOL_WRITE_ABI,
    functionName: 'repay',
    args: [asset as Address, parsedAmount, 2n, onBehalfOf as Address],
  });

  const receipt = await waitForTx(network, hash);
  updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

  return { action: 'repay', protocol: 'aave-v3', asset: symbol, amount: `${amount} ${symbol}`, txHash: hash, blockNumber: receipt.blockNumber.toString(), network: networkLabel };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const positional = args.filter(a => !a.startsWith('--'));
  const action = positional[0]; // supply, withdraw, borrow, repay
  const asset = positional[1];
  const amount = positional[2];

  if (!action || !asset || !amount) {
    console.error('Usage:');
    console.error('  tsx src/tools/aave-actions.ts supply <assetAddress> <amount> [--sepolia]');
    console.error('  tsx src/tools/aave-actions.ts withdraw <assetAddress> <amount|max> [--sepolia]');
    console.error('  tsx src/tools/aave-actions.ts borrow <assetAddress> <amount> [--sepolia]');
    console.error('  tsx src/tools/aave-actions.ts repay <assetAddress> <amount|max> [--sepolia]');
    process.exit(1);
  }

  try {
    let result;
    switch (action) {
      case 'supply': result = await aaveSupply(asset, amount, network); break;
      case 'withdraw': result = await aaveWithdraw(asset, amount, network); break;
      case 'borrow': result = await aaveBorrow(asset, amount, network); break;
      case 'repay': result = await aaveRepay(asset, amount, network); break;
      default: throw new Error(`Unknown action: ${action}`);
    }
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
