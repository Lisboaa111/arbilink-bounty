import { formatUnits, type Address } from 'viem';
import { getClient, parseNetwork } from '../lib/client.js';
import { TOKEN_DECIMALS, TOKEN_NAMES, ERC20_ABI, getDefaultTokenList, type Network } from '../lib/constants.js';

interface TokenBalance {
  symbol: string;
  address: string;
  balance: string;
  rawBalance: string;
}

interface PortfolioSummary {
  address: string;
  ethBalance: string;
  tokens: TokenBalance[];
  chain: string;
}

export async function getPortfolio(
  address: string,
  network: Network = 'mainnet',
  tokenAddresses?: string[]
): Promise<PortfolioSummary> {
  const client = getClient(network);
  const addr = address as Address;
  const tokens = tokenAddresses || getDefaultTokenList(network);

  const [ethBalance, ...tokenResults] = await Promise.all([
    client.getBalance({ address: addr }),
    ...tokens.map((token) =>
      client.readContract({
        address: token as Address,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [addr],
      }).catch(() => 0n)
    ),
  ]);

  const tokenBalances: TokenBalance[] = tokens
    .map((token, i) => {
      const raw = tokenResults[i] as bigint;
      const decimals = TOKEN_DECIMALS[token] || 18;
      const symbol = TOKEN_NAMES[token] || token.slice(0, 8);
      return {
        symbol,
        address: token,
        balance: formatUnits(raw, decimals),
        rawBalance: raw.toString(),
      };
    })
    .filter((t) => t.rawBalance !== '0');

  const chainName = network === 'sepolia' ? 'Arbitrum Sepolia (421614)' : 'Arbitrum One (42161)';

  return {
    address,
    ethBalance: formatUnits(ethBalance, 18),
    tokens: tokenBalances,
    chain: chainName,
  };
}

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const network = parseNetwork(args.find(a => a.startsWith('--')));
  const address = args.find(a => a.startsWith('0x'));

  if (!address) {
    console.error('Usage: tsx src/tools/wallet-reader.ts <address> [--sepolia]');
    process.exit(1);
  }
  try {
    const result = await getPortfolio(address, network);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}
