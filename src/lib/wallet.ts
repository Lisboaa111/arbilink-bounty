import { createWalletClient, http, type WalletClient, type PublicClient } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { arbitrum, arbitrumSepolia } from 'viem/chains';
import { getClient } from './client.js';
import type { Network } from './constants.js';
import 'dotenv/config';

export function getWalletClient(network: Network): WalletClient {
  const pk = process.env.PRIVATE_KEY;
  if (!pk) throw new Error('PRIVATE_KEY not set in .env');

  const account = privateKeyToAccount(pk as `0x${string}`);
  const chain = network === 'sepolia' ? arbitrumSepolia : arbitrum;
  const rpc = network === 'sepolia'
    ? (process.env.RPC_URL_ARB_SEPOLIA || 'https://sepolia-rollup.arbitrum.io/rpc')
    : (process.env.RPC_URL_ARB || 'https://arb1.arbitrum.io/rpc');

  return createWalletClient({ account, chain, transport: http(rpc) });
}

export function getWalletAddress(): string {
  const pk = process.env.PRIVATE_KEY;
  if (!pk) throw new Error('PRIVATE_KEY not set in .env');
  return privateKeyToAccount(pk as `0x${string}`).address;
}

export async function waitForTx(network: Network, hash: `0x${string}`) {
  const client = getClient(network);
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') {
    throw new Error(`Transaction reverted: ${hash}`);
  }
  return receipt;
}
