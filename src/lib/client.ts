import { createPublicClient, http, type PublicClient } from 'viem';
import { arbitrum, arbitrumSepolia } from 'viem/chains';
import type { Network } from './constants.js';
import 'dotenv/config';

export const arbClient: PublicClient = createPublicClient({
  chain: arbitrum,
  transport: http(process.env.RPC_URL_ARB || 'https://arb1.arbitrum.io/rpc'),
});

export const arbSepoliaClient: PublicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(process.env.RPC_URL_ARB_SEPOLIA || 'https://sepolia-rollup.arbitrum.io/rpc'),
});

export function getClient(network: Network): PublicClient {
  return network === 'sepolia' ? arbSepoliaClient : arbClient;
}

export function parseNetwork(arg?: string): Network {
  if (arg === '--sepolia' || arg === 'sepolia' || arg === '--testnet') return 'sepolia';
  return 'mainnet';
}
