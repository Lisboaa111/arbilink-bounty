import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { getMarketsSummary, getFundingOpportunities } from './tools/gmx-markets.js';
import { getPortfolio } from './tools/wallet-reader.js';
import { getAllPrices, getTokenPrice } from './tools/token-prices.js';
import { getSwapQuote } from './tools/uniswap-quotes.js';
import { getChainInfo, getGasEstimates } from './tools/chain-info.js';
import { getReserves, getUserPosition } from './tools/aave-lending.js';
import { getPoolCount, getCamelotQuote } from './tools/camelot-dex.js';
import { getAllChainlinkPrices, getChainlinkPrice } from './tools/chainlink-prices.js';
import { getRadiantReserves, getRadiantUserPosition } from './tools/radiant-lending.js';
import { getPendleMarkets, getPendleAssets } from './tools/pendle-markets.js';
import { getGainsInfo } from './tools/gains-trade.js';
import { getSiloInfo } from './tools/silo-lending.js';
import { TOKENS, SEPOLIA_TOKENS, type Network } from './lib/constants.js';

const app = new Hono();

function getNetwork(c: { req: { query: (k: string) => string | undefined } }): Network {
  return c.req.query('network') === 'sepolia' ? 'sepolia' : 'mainnet';
}

// Health check
app.get('/', (c) => c.json({
  name: 'Arbitrum DeFi Intelligence Agent',
  version: '1.0.0',
  chains: ['Arbitrum One (42161)', 'Arbitrum Sepolia (421614)'],
  usage: 'Add ?network=sepolia to any endpoint for testnet data',
  endpoints: ['/markets', '/markets/funding', '/portfolio/:address', '/prices', '/quote', '/chain', '/chain/gas', '/aave/reserves', '/aave/user/:address', '/camelot/pools', '/camelot/quote', '/chainlink/prices'],
}));

// GMX Markets
app.get('/markets', async (c) => {
  const network = getNetwork(c);
  const data = await getMarketsSummary(network);
  return c.json({ markets: data, count: data.length });
});

app.get('/markets/funding', async (c) => {
  const network = getNetwork(c);
  const data = await getFundingOpportunities(network);
  return c.json({ opportunities: data });
});

// Portfolio
app.get('/portfolio/:address', async (c) => {
  const address = c.req.param('address');
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return c.json({ error: 'Invalid address' }, 400);
  }
  const network = getNetwork(c);
  const data = await getPortfolio(address, network);
  return c.json(data);
});

// Prices
app.get('/prices', async (c) => {
  const network = getNetwork(c);
  const data = await getAllPrices(network);
  return c.json({ prices: data });
});

app.get('/prices/:token', async (c) => {
  const token = c.req.param('token');
  const network = getNetwork(c);
  const tokenMap = network === 'sepolia' ? SEPOLIA_TOKENS : TOKENS;
  const address = token.startsWith('0x') ? token : (tokenMap as Record<string, string>)[token.toUpperCase()];
  if (!address) return c.json({ error: 'Unknown token. Provide address or symbol.' }, 400);
  const data = await getTokenPrice(address, network);
  return c.json(data);
});

// Swap Quotes
app.get('/quote', async (c) => {
  const network = getNetwork(c);
  const tokens = network === 'sepolia' ? SEPOLIA_TOKENS : TOKENS;
  const tokenIn = c.req.query('tokenIn') || tokens.WETH;
  const tokenOut = c.req.query('tokenOut') || tokens.USDC;
  const amount = c.req.query('amount') || '1';
  const data = await getSwapQuote(tokenIn, tokenOut, amount, network);
  return c.json(data);
});

// Chain Info
app.get('/chain', async (c) => {
  const network = getNetwork(c);
  const data = await getChainInfo(network);
  return c.json(data);
});

app.get('/chain/gas', async (c) => {
  const network = getNetwork(c);
  const data = await getGasEstimates(network);
  return c.json(data);
});

// Aave V3 Lending
app.get('/aave/reserves', async (c) => {
  const network = getNetwork(c);
  const data = await getReserves(network);
  return c.json({ reserves: data, count: data.length });
});

app.get('/aave/user/:address', async (c) => {
  const address = c.req.param('address');
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return c.json({ error: 'Invalid address' }, 400);
  const network = getNetwork(c);
  const data = await getUserPosition(address, network);
  return c.json(data);
});

// Camelot DEX
app.get('/camelot/pools', async (c) => {
  const network = getNetwork(c);
  const data = await getPoolCount(network);
  return c.json(data);
});

app.get('/camelot/quote', async (c) => {
  const network = getNetwork(c);
  const tokens = network === 'sepolia' ? SEPOLIA_TOKENS : TOKENS;
  const tokenIn = c.req.query('tokenIn') || tokens.WETH;
  const tokenOut = c.req.query('tokenOut') || tokens.USDC;
  const amount = c.req.query('amount') || '1';
  const data = await getCamelotQuote(tokenIn, tokenOut, amount, network);
  return c.json(data);
});

// Chainlink Price Feeds
app.get('/chainlink/prices', async (c) => {
  const network = getNetwork(c);
  const data = await getAllChainlinkPrices(network);
  return c.json({ prices: data });
});

app.get('/chainlink/prices/:pair', async (c) => {
  const pair = c.req.param('pair').toUpperCase().replace('-', '/');
  const network = getNetwork(c);
  const data = await getChainlinkPrice(pair, network);
  return c.json(data);
});

// Radiant V2 Lending
app.get('/radiant/reserves', async (c) => {
  const network = getNetwork(c);
  const data = await getRadiantReserves(network);
  return c.json({ reserves: data, count: data.length });
});

app.get('/radiant/user/:address', async (c) => {
  const address = c.req.param('address');
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return c.json({ error: 'Invalid address' }, 400);
  const network = getNetwork(c);
  const data = await getRadiantUserPosition(address, network);
  return c.json(data);
});

// Pendle Finance
app.get('/pendle/markets', async (c) => {
  const network = getNetwork(c);
  const data = await getPendleMarkets(network);
  return c.json({ markets: data, count: data.length });
});

app.get('/pendle/assets', async (c) => {
  const network = getNetwork(c);
  const data = await getPendleAssets(network);
  return c.json({ assets: data, count: data.length });
});

// Gains Network
app.get('/gains/info', async (c) => {
  const network = getNetwork(c);
  const data = await getGainsInfo(network);
  return c.json(data);
});

// Silo Finance
app.get('/silo/info', async (c) => {
  const network = getNetwork(c);
  const data = await getSiloInfo(network);
  return c.json(data);
});

// Agent Card (A2A discovery)
app.get('/.well-known/agent-card.json', (c) => c.json({
  name: 'Arbitrum DeFi Intelligence Agent',
  description: 'AI agent providing real-time DeFi intelligence on Arbitrum One and Arbitrum Sepolia — GMX markets, wallet portfolios, token prices, swap quotes, chain analytics.',
  version: '1.0.0',
  capabilities: ['gmx-market-data', 'wallet-portfolio-reading', 'token-price-feeds', 'uniswap-swap-quotes', 'arbitrum-chain-analytics', 'aave-v3-lending', 'camelot-dex', 'chainlink-oracles'],
  chains: ['arbitrum-one', 'arbitrum-sepolia'],
  protocols: ['gmx-v2', 'uniswap-v3', 'aave-v3', 'camelot', 'chainlink', 'radiant-v2', 'pendle', 'gains-network', 'silo-finance'],
  endpoints: {
    markets: '/markets',
    funding: '/markets/funding',
    portfolio: '/portfolio/:address',
    prices: '/prices',
    quote: '/quote',
    chain: '/chain',
    gas: '/chain/gas',
  },
}));

const port = parseInt(process.env.PORT || '3000');
console.log(`Arbitrum DeFi Intelligence Agent running on http://localhost:${port}`);
serve({ fetch: app.fetch, port });
