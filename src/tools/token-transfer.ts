import { parseUnits, formatUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { getWalletClient, getWalletAddress, waitForTx } from '../lib/wallet.js';
import { recordTx, updateTx } from '../lib/history.js';
import { TOKEN_DECIMALS, TOKEN_NAMES, ERC20_WRITE_ABI, ERC20_ABI, type Network } from '../lib/constants.js';

interface TransferResult {
  action: string;
  token: string;
  amount: string;
  from: string;
  to: string;
  txHash: string;
  blockNumber: string;
  network: string;
}

export async function transferToken(
  tokenAddress: string,
  to: string,
  amount: string,
  network: Network = 'mainnet'
): Promise<TransferResult> {
  const wallet = getWalletClient(network);
  const from = getWalletAddress();
  const decimals = TOKEN_DECIMALS[tokenAddress] || 18;
  const symbol = TOKEN_NAMES[tokenAddress] || tokenAddress.slice(0, 8);
  const parsedAmount = parseUnits(amount, decimals);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const record = recordTx({
    network: networkLabel,
    action: 'transfer',
    protocol: 'erc20',
    params: { token: symbol, amount, to },
    txHash: '',
    status: 'pending',
  });

  const hash = await wallet.writeContract({
    address: tokenAddress as Address,
    abi: ERC20_WRITE_ABI,
    functionName: 'transfer',
    args: [to as Address, parsedAmount],
  });

  updateTx(record.txHash, { txHash: hash, status: 'pending' });
  // Fix: record was created with empty txHash, update with real hash
  record.txHash = hash;

  const receipt = await waitForTx(network, hash);
  updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

  return {
    action: 'transfer',
    token: symbol,
    amount: `${amount} ${symbol}`,
    from,
    to,
    txHash: hash,
    blockNumber: receipt.blockNumber.toString(),
    network: networkLabel,
  };
}

export async function transferETH(
  to: string,
  amount: string,
  network: Network = 'mainnet'
): Promise<TransferResult> {
  const wallet = getWalletClient(network);
  const from = getWalletAddress();
  const parsedAmount = parseUnits(amount, 18);
  const networkLabel = network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one';

  const record = recordTx({
    network: networkLabel,
    action: 'transfer-eth',
    protocol: 'native',
    params: { amount, to },
    txHash: '',
    status: 'pending',
  });

  const hash = await wallet.sendTransaction({
    to: to as Address,
    value: parsedAmount,
  });

  updateTx(record.txHash, { txHash: hash });
  record.txHash = hash;

  const receipt = await waitForTx(network, hash);
  updateTx(hash, { status: 'success', blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString() });

  return {
    action: 'transfer-eth',
    token: 'ETH',
    amount: `${amount} ETH`,
    from,
    to,
    txHash: hash,
    blockNumber: receipt.blockNumber.toString(),
    network: networkLabel,
  };
}

export async function getTokenBalance(tokenAddress: string, network: Network = 'mainnet'): Promise<string> {
  const client = getClient(network);
  const owner = getWalletAddress();
  const decimals = TOKEN_DECIMALS[tokenAddress] || 18;
  const balance = await client.readContract({
    address: tokenAddress as Address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [owner as Address],
  });
  return formatUnits(balance as bigint, decimals);
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const positional = args.filter(a => !a.startsWith('--'));
  const action = positional[0]; // 'eth' or token address
  const to = positional[1];
  const amount = positional[2];

  if (!action || !to || !amount) {
    console.error('Usage:');
    console.error('  tsx src/tools/token-transfer.ts eth <to> <amount> [--sepolia]');
    console.error('  tsx src/tools/token-transfer.ts <tokenAddress> <to> <amount> [--sepolia]');
    process.exit(1);
  }

  try {
    if (action === 'eth') {
      const result = await transferETH(to, amount, network);
      console.log(JSON.stringify(result, null, 2));
    } else {
      const result = await transferToken(action, to, amount, network);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
