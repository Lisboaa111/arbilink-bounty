import { createWalletClient, createPublicClient, http, type Address } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { arbitrumSepolia } from 'viem/chains';
import 'dotenv/config';

// ERC-8004 Identity Registry ABI — register(string) mints to msg.sender
const REGISTRY_ABI = [
  {
    inputs: [{ name: 'agentURI', type: 'string' }],
    name: 'register',
    outputs: [{ name: 'agentId', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'register',
    outputs: [{ name: 'agentId', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ name: 'owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

const REGISTRY_ADDRESS: Address = '0x8004A818BFB912233c491871b3d84c89A494BD9e';

async function main() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    console.error('Error: PRIVATE_KEY not set in .env');
    process.exit(1);
  }

  const account = privateKeyToAccount(privateKey as `0x${string}`);
  console.log(`Agent wallet: ${account.address}`);

  const publicClient = createPublicClient({
    chain: arbitrumSepolia,
    transport: http('https://sepolia-rollup.arbitrum.io/rpc'),
  });

  const walletClient = createWalletClient({
    account,
    chain: arbitrumSepolia,
    transport: http('https://sepolia-rollup.arbitrum.io/rpc'),
  });

  // Build agent metadata as a data URI (no IPFS needed)
  const agentMetadata = {
    name: 'Arbitrum DeFi Intelligence Agent',
    description: 'AI agent that provides real-time DeFi intelligence on Arbitrum — GMX market data, wallet portfolio tracking, on-chain token prices via Uniswap V3, swap quotes, and chain analytics. Built as a Claude Code skill.',
    version: '1.0.0',
    capabilities: [
      'gmx-market-data',
      'wallet-portfolio-reading',
      'token-price-feeds',
      'uniswap-swap-quotes',
      'arbitrum-chain-analytics',
    ],
    chains: ['arbitrum-one', 'arbitrum-sepolia'],
    protocols: ['gmx-v2', 'uniswap-v3'],
    framework: 'claude-code-skill',
    agent_wallet: account.address,
  };

  const metadataJson = JSON.stringify(agentMetadata);
  const dataUri = `data:application/json;base64,${Buffer.from(metadataJson).toString('base64')}`;

  console.log('\nAgent metadata:');
  console.log(JSON.stringify(agentMetadata, null, 2));

  // Check current balance
  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`\nWallet balance: ${Number(balance) / 1e18} ETH (Arbitrum Sepolia)`);

  if (balance === 0n) {
    console.error('\nError: No Sepolia ETH. Get some from:');
    console.error('  - https://faucet.quicknode.com/arbitrum/sepolia');
    console.error('  - https://www.l2faucet.com/arbitrum');
    console.error('  - https://arbitrum.faucet.dev/');
    process.exit(1);
  }

  // Check if already registered
  const existingBalance = await publicClient.readContract({
    address: REGISTRY_ADDRESS,
    abi: REGISTRY_ABI,
    functionName: 'balanceOf',
    args: [account.address],
  });

  if (existingBalance > 0n) {
    console.log(`\nAgent already registered (owns ${existingBalance} identity NFT(s))`);
    return;
  }

  // Register — register(string agentURI) mints to msg.sender
  console.log('\nRegistering agent on Arbitrum Sepolia identity registry...');
  const hash = await walletClient.writeContract({
    address: REGISTRY_ADDRESS,
    abi: REGISTRY_ABI,
    functionName: 'register',
    args: [dataUri],
  });

  console.log(`Transaction hash: ${hash}`);
  console.log('Waiting for confirmation...');

  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`\nRegistered! Block: ${receipt.blockNumber}, Status: ${receipt.status}`);
  console.log(`View on explorer: https://sepolia.arbiscan.io/tx/${hash}`);
}

main().catch((err) => {
  console.error('Registration failed:', err.message);
  process.exit(1);
});
