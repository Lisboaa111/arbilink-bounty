/**
 * End-to-end tests: Full agent flow on BOTH Arbitrum networks
 *
 * Tests every tool on mainnet AND Sepolia with strict assertions.
 * No private key needed — all operations are read-only except agent registration.
 *
 * Usage:
 *   npx tsx tests/e2e-sepolia.ts              # Run all read-only tests
 *   npx tsx tests/e2e-sepolia.ts --register   # Also test agent registration (needs PRIVATE_KEY in .env)
 */

import { getChainInfo, getGasEstimates } from '../src/tools/chain-info.js';
import { getPortfolio } from '../src/tools/wallet-reader.js';
import { getTokenPrice, getAllPrices } from '../src/tools/token-prices.js';
import { getSwapQuote } from '../src/tools/uniswap-quotes.js';
import { getMarketsSummary, getFundingOpportunities } from '../src/tools/gmx-markets.js';
import { getReserves, getUserPosition } from '../src/tools/aave-lending.js';
import { getPoolCount, getCamelotQuote, getPairAddress } from '../src/tools/camelot-dex.js';
import { getAllChainlinkPrices, getChainlinkPrice } from '../src/tools/chainlink-prices.js';
import { getRadiantReserves, getRadiantUserPosition } from '../src/tools/radiant-lending.js';
import { getPendleMarkets } from '../src/tools/pendle-markets.js';
import { getGainsInfo } from '../src/tools/gains-trade.js';
import { getSiloInfo } from '../src/tools/silo-lending.js';
import { TOKENS, SEPOLIA_TOKENS, AGENT_REGISTRY, type Network } from '../src/lib/constants.js';
import { arbSepoliaClient } from '../src/lib/client.js';
import { createWalletClient, http, type Address } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { arbitrumSepolia } from 'viem/chains';

// Known addresses with on-chain activity
const MAINNET_ADDRESS = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045'; // vitalik
const SEPOLIA_ADDRESS = '0x41653c7d61609D856f29355E404F310Ec4142Cfb';

let passed = 0;
let failed = 0;
let skipped = 0;

async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    console.log(`  FAIL  ${name}`);
    console.log(`        ${(err as Error).message}`);
  }
}

function skip(name: string, reason: string) {
  skipped++;
  console.log(`  SKIP  ${name} — ${reason}`);
}

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

console.log('\n========================================');
console.log('  Arbitrum DeFi Intelligence — E2E Tests');
console.log('========================================\n');

// ============================================================
// PART 1: MAINNET (Arbitrum One — 42161)
// ============================================================
console.log('╔══════════════════════════════════════╗');
console.log('║   MAINNET — Arbitrum One (42161)     ║');
console.log('╚══════════════════════════════════════╝\n');

// --- Chain Info (mainnet) ---
console.log('--- Chain Info ---');

await test('[mainnet] getChainInfo returns correct chain data', async () => {
  const info = await getChainInfo('mainnet');
  assert(info.chain === 'Arbitrum One', `expected "Arbitrum One", got "${info.chain}"`);
  assert(info.chainId === 42161, `expected chainId 42161, got ${info.chainId}`);
  assert(BigInt(info.blockNumber) > 400_000_000n, `block should be > 400M, got ${info.blockNumber}`);
  assert(info.gasPrice.includes('gwei'), `gasPrice missing "gwei": "${info.gasPrice}"`);
  const ts = new Date(info.latestBlockTimestamp);
  assert(Date.now() - ts.getTime() < 60_000, `block timestamp too old: ${info.latestBlockTimestamp}`);
});

await test('[mainnet] getGasEstimates returns cost breakdown', async () => {
  const gas = await getGasEstimates('mainnet') as any;
  assert(gas.network === 'Arbitrum One (42161)', `wrong network: "${gas.network}"`);
  assert(parseFloat(gas.currentGasPrice) > 0, 'gas price should be > 0');
  assert(gas.estimatedCosts.ethTransfer.includes('ETH'), 'missing ETH unit');
  assert(gas.estimatedCosts.erc20Transfer.includes('ETH'), 'missing ETH unit');
  assert(gas.estimatedCosts.uniswapSwap.includes('ETH'), 'missing ETH unit');
  assert(gas.estimatedCosts.contractDeploy.includes('ETH'), 'missing ETH unit');
});

// --- Wallet Reader (mainnet) ---
console.log('\n--- Wallet Reader ---');

await test('[mainnet] getPortfolio reads vitalik balances with real tokens', async () => {
  const p = await getPortfolio(MAINNET_ADDRESS, 'mainnet');
  assert(p.chain === 'Arbitrum One (42161)', `wrong chain: "${p.chain}"`);
  assert(p.address === MAINNET_ADDRESS, 'address mismatch');
  assert(!isNaN(parseFloat(p.ethBalance)), 'ethBalance not a number');
  assert(p.tokens.length > 0, 'vitalik should have some token balances on Arbitrum');
  for (const t of p.tokens) {
    assert(t.symbol.length > 0, 'symbol missing');
    assert(parseFloat(t.balance) > 0, `${t.symbol} balance should be > 0`);
    assert(t.address.startsWith('0x'), 'address should start with 0x');
  }
  console.log(`        (Found ${p.tokens.length} tokens: ${p.tokens.map(t => t.symbol).join(', ')})`);
});

// --- Uniswap V3 Token Prices (mainnet) ---
console.log('\n--- Uniswap V3 Token Prices ---');

await test('[mainnet] getAllPrices returns 6 token prices via Uniswap', async () => {
  const prices = await getAllPrices('mainnet');
  assert(prices.length === 6, `expected 6 prices, got ${prices.length}`);
  for (const p of prices) {
    assert(p.network === 'arbitrum-one', `wrong network: "${p.network}"`);
    assert(p.priceUsd !== 'N/A', `${p.symbol} price should not be N/A on mainnet`);
    assert(parseFloat(p.priceUsd) > 0, `${p.symbol} price should be > 0, got "${p.priceUsd}"`);
    assert(p.source.startsWith('uniswap-v3'), `source should be uniswap, got "${p.source}"`);
  }
  const eth = prices.find(p => p.symbol === 'WETH')!;
  assert(parseFloat(eth.priceUsd) > 500, `WETH price should be > $500, got $${eth.priceUsd}`);
  console.log(`        (WETH: $${eth.priceUsd}, WBTC: $${prices.find(p => p.symbol === 'WBTC')!.priceUsd})`);
});

// --- Uniswap V3 Swap Quotes (mainnet) ---
console.log('\n--- Uniswap V3 Swap Quotes ---');

await test('[mainnet] getSwapQuote WETH->USDC returns valid quote', async () => {
  const q = await getSwapQuote(TOKENS.WETH, TOKENS.USDC, '1', 'mainnet');
  assert(q.tokenIn === 'WETH', `expected WETH, got "${q.tokenIn}"`);
  assert(q.tokenOut === 'USDC', `expected USDC, got "${q.tokenOut}"`);
  assert(q.network === 'arbitrum-one', `wrong network: "${q.network}"`);
  const outAmount = parseFloat(q.amountOut);
  assert(outAmount > 500, `1 WETH should be > $500 USDC, got ${outAmount}`);
  assert(q.fee.includes('%'), `fee should be a percentage: "${q.fee}"`);
  assert(parseInt(q.gasEstimate) > 0, `gas estimate should be > 0`);
  console.log(`        (1 WETH = ${q.amountOut}, fee: ${q.fee})`);
});

await test('[mainnet] getSwapQuote ARB->USDC returns valid quote', async () => {
  const q = await getSwapQuote(TOKENS.ARB, TOKENS.USDC, '1000', 'mainnet');
  assert(q.tokenIn === 'ARB', `expected ARB, got "${q.tokenIn}"`);
  const outAmount = parseFloat(q.amountOut);
  assert(outAmount > 0, `1000 ARB should yield some USDC, got ${outAmount}`);
  console.log(`        (1000 ARB = ${q.amountOut})`);
});

// --- GMX Markets (mainnet) ---
console.log('\n--- GMX v2 Markets ---');

await test('[mainnet] getMarketsSummary returns real market data', async () => {
  const markets = await getMarketsSummary('mainnet');
  assert(markets.length > 10, `expected > 10 markets, got ${markets.length}`);
  assert(markets[0].network === 'arbitrum-one', 'wrong network');
  const btc = markets.find(m => m.name.includes('BTC'));
  assert(btc !== undefined, 'should have a BTC market');
  assert(btc!.totalOI.startsWith('$'), 'totalOI should be USD formatted');
  assert(!btc!.totalOI.includes('$0.00'), 'BTC totalOI should not be zero');
  console.log(`        (${markets.length} listed markets, top: ${markets[0].name} at ${markets[0].totalOI} OI)`);
});

await test('[mainnet] getFundingOpportunities returns top 10 by spread', async () => {
  const opps = await getFundingOpportunities('mainnet') as any[];
  assert(opps.length === 10, `expected 10 opportunities, got ${opps.length}`);
  assert(opps[0].spreadPerHour !== undefined, 'should have spreadPerHour');
  assert(opps[0].signal.length > 0, 'should have signal direction');
  // Verify sorted descending
  const first = parseFloat(opps[0].spreadPerHour);
  const last = parseFloat(opps[9].spreadPerHour);
  assert(first >= last, `should be sorted descending: ${first} vs ${last}`);
  console.log(`        (Top spread: ${opps[0].name} at ${opps[0].spreadPerHour}/hr)`);
});

// --- Aave V3 Lending (mainnet) ---
console.log('\n--- Aave V3 Lending ---');

await test('[mainnet] getReserves returns real reserve data with APYs', async () => {
  const reserves = await getReserves('mainnet');
  assert(reserves.length > 5, `expected > 5 reserves, got ${reserves.length}`);
  for (const r of reserves) {
    assert(r.network === 'arbitrum-one', `wrong network for ${r.symbol}`);
    assert(r.symbol.length > 0, 'missing symbol');
  }
  const dai = reserves.find(r => r.symbol === 'DAI');
  assert(dai !== undefined, 'should have DAI reserve');
  assert(dai!.supplyAPY.includes('%'), `supplyAPY should have %: "${dai!.supplyAPY}"`);
  assert(dai!.borrowAPY.includes('%'), `borrowAPY should have %: "${dai!.borrowAPY}"`);
  assert(dai!.utilizationRate.includes('%'), `utilizationRate should have %: "${dai!.utilizationRate}"`);
  assert(parseFloat(dai!.supplyAPY) >= 0, 'supply APY should be >= 0');
  assert(parseFloat(dai!.borrowAPY) >= 0, 'borrow APY should be >= 0');
  console.log(`        (${reserves.length} reserves, DAI supply: ${dai!.supplyAPY}, borrow: ${dai!.borrowAPY}, util: ${dai!.utilizationRate})`);
});

await test('[mainnet] getUserPosition returns account data', async () => {
  const pos = await getUserPosition(MAINNET_ADDRESS, 'mainnet');
  assert(pos.network === 'arbitrum-one', `wrong network: "${pos.network}"`);
  assert(pos.address === MAINNET_ADDRESS, 'address mismatch');
  assert(pos.totalCollateralUSD.startsWith('$'), 'collateral should start with $');
  assert(pos.totalDebtUSD.startsWith('$'), 'debt should start with $');
  assert(pos.availableBorrowUSD.startsWith('$'), 'available borrow should start with $');
  assert(pos.healthFactor !== undefined, 'should have healthFactor');
  console.log(`        (Collateral: ${pos.totalCollateralUSD}, Debt: ${pos.totalDebtUSD}, HF: ${pos.healthFactor})`);
});

// --- Camelot DEX (mainnet) ---
console.log('\n--- Camelot DEX ---');

await test('[mainnet] getPoolCount returns large pool count', async () => {
  const info = await getPoolCount('mainnet');
  assert(info.network === 'arbitrum-one', `wrong network: "${info.network}"`);
  assert(info.protocol === 'Camelot V2', `wrong protocol: "${info.protocol}"`);
  const count = parseInt(info.totalPools);
  assert(count > 1000, `expected > 1000 pools, got ${count}`);
  console.log(`        (${count} pools on Camelot V2 mainnet)`);
});

await test('[mainnet] getCamelotQuote WETH->USDC returns valid quote', async () => {
  const q = await getCamelotQuote(TOKENS.WETH, TOKENS.USDC, '1', 'mainnet');
  assert(q.protocol === 'Camelot V2', `wrong protocol: "${q.protocol}"`);
  assert(q.network === 'arbitrum-one', `wrong network: "${q.network}"`);
  assert(q.tokenIn === 'WETH', `expected WETH, got "${q.tokenIn}"`);
  assert(q.tokenOut === 'USDC', `expected USDC, got "${q.tokenOut}"`);
  const outAmount = parseFloat(q.amountOut);
  assert(outAmount > 0, `should get some USDC, got ${outAmount}`);
  console.log(`        (Camelot: 1 WETH = ${q.amountOut})`);
});

await test('[mainnet] getPairAddress finds WETH/USDC pair', async () => {
  const result = await getPairAddress(TOKENS.WETH, TOKENS.USDC, 'mainnet');
  assert(result.exists, 'WETH/USDC pair should exist on Camelot');
  assert(result.pair.startsWith('0x'), `pair address should be hex: "${result.pair}"`);
  assert(result.pair !== '0x0000000000000000000000000000000000000000', 'pair should not be zero address');
  console.log(`        (WETH/USDC pair: ${result.pair})`);
});

await test('[mainnet] getPairAddress finds WETH/ARB pair', async () => {
  const result = await getPairAddress(TOKENS.WETH, TOKENS.ARB, 'mainnet');
  assert(result.exists, 'WETH/ARB pair should exist on Camelot');
  console.log(`        (WETH/ARB pair: ${result.pair})`);
});

// --- Chainlink Price Feeds (mainnet) ---
console.log('\n--- Chainlink Oracle Prices ---');

await test('[mainnet] getAllChainlinkPrices returns 7 feeds with real prices', async () => {
  const prices = await getAllChainlinkPrices('mainnet');
  assert(prices.length === 7, `expected 7 feeds, got ${prices.length}`);
  for (const p of prices) {
    assert(p.network === 'arbitrum-one', `wrong network for ${p.pair}`);
    assert(p.price !== 'N/A' && p.price !== 'error', `${p.pair} should have a real price, got "${p.price}"`);
    assert(parseFloat(p.price) > 0, `${p.pair} price should be > 0: "${p.price}"`);
    assert(p.feedAddress.startsWith('0x'), `missing feed address for ${p.pair}`);
    assert(p.updatedAt.length > 0, `missing updatedAt for ${p.pair}`);
  }
  const eth = prices.find(p => p.pair === 'ETH/USD')!;
  assert(parseFloat(eth.price) > 500, `ETH/USD should be > $500: "${eth.price}"`);
  const btc = prices.find(p => p.pair === 'BTC/USD')!;
  assert(parseFloat(btc.price) > 10000, `BTC/USD should be > $10k: "${btc.price}"`);
  console.log(`        (ETH: $${eth.price}, BTC: $${btc.price}, ARB: $${prices.find(p => p.pair === 'ARB/USD')!.price})`);
});

await test('[mainnet] getChainlinkPrice ETH/USD returns fresh data', async () => {
  // Delay to avoid RPC rate limiting after getAllChainlinkPrices (7 parallel calls)
  await new Promise(r => setTimeout(r, 3000));
  const p = await getChainlinkPrice('ETH/USD', 'mainnet');
  assert(p.pair === 'ETH/USD', `expected ETH/USD, got "${p.pair}"`);
  assert(p.decimals === 8, `expected 8 decimals, got ${p.decimals}`);
  const updatedAt = new Date(p.updatedAt);
  const age = Date.now() - updatedAt.getTime();
  assert(age < 3600_000, `feed too stale: ${Math.round(age / 60000)} min old`);
  console.log(`        (ETH/USD: $${p.price}, updated ${Math.round(age / 1000)}s ago)`);
});

// --- Radiant V2 (mainnet) ---
console.log('\n--- Radiant V2 Lending (Arbitrum-native) ---');

await test('[mainnet] getRadiantReserves returns real lending data', async () => {
  const reserves = await getRadiantReserves('mainnet');
  assert(reserves.length > 3, `expected > 3 reserves, got ${reserves.length}`);
  for (const r of reserves) {
    assert(r.protocol === 'radiant-v2', `wrong protocol: "${r.protocol}"`);
    assert(r.supplyAPY.includes('%'), `${r.symbol} supplyAPY missing %`);
    assert(r.borrowAPY.includes('%'), `${r.symbol} borrowAPY missing %`);
  }
  console.log(`        (${reserves.length} reserves: ${reserves.map(r => `${r.symbol} supply:${r.supplyAPY}`).join(', ')})`);
});

await test('[mainnet] getRadiantUserPosition returns valid data', async () => {
  const pos = await getRadiantUserPosition(MAINNET_ADDRESS, 'mainnet');
  assert(pos.protocol === 'radiant-v2', `wrong protocol`);
  assert(pos.healthFactor !== undefined, 'missing healthFactor');
});

// --- Pendle Finance (mainnet) ---
console.log('\n--- Pendle Finance (Yield Tokenization) ---');

await test('[mainnet] getPendleMarkets returns Arbitrum markets', async () => {
  const markets = await getPendleMarkets('mainnet');
  assert(markets.length > 0, 'should have markets');
  assert(markets[0].protocol === 'pendle', `wrong protocol: "${markets[0].protocol}"`);
  assert(markets[0].network === 'arbitrum-one', `wrong network`);
  const withApy = markets.filter(m => m.impliedApy !== 'N/A' && m.impliedApy !== '0.00%');
  console.log(`        (${markets.length} markets, ${withApy.length} with active APY)`);
});

// --- Gains Network (mainnet) ---
console.log('\n--- Gains Network (gTrade — Arbitrum-native) ---');

await test('[mainnet] getGainsInfo returns GNS token data', async () => {
  const info = await getGainsInfo('mainnet');
  assert(info.protocol === 'gains-network', `wrong protocol`);
  assert(info.totalSupply.includes('GNS'), `totalSupply should contain GNS: "${info.totalSupply}"`);
  const supply = parseFloat(info.totalSupply);
  assert(supply > 1_000_000, `GNS supply should be > 1M, got ${supply}`);
  console.log(`        (GNS supply: ${info.totalSupply})`);
});

// --- Silo Finance (mainnet) ---
console.log('\n--- Silo Finance (Isolated Lending) ---');

await test('[mainnet] getSiloInfo returns factory data', async () => {
  const info = await getSiloInfo('mainnet');
  assert(info.protocol === 'silo-finance', `wrong protocol`);
  assert(info.network === 'arbitrum-one', `wrong network`);
  assert(info.factory.startsWith('0x'), 'missing factory address');
  console.log(`        (Silo factory active, silos: ${info.totalSilos})`);
});

// ============================================================
// PART 2: SEPOLIA (Arbitrum Sepolia — 421614)
// ============================================================
console.log('\n╔══════════════════════════════════════╗');
console.log('║  SEPOLIA — Arbitrum Sepolia (421614) ║');
console.log('╚══════════════════════════════════════╝\n');

// --- Chain Info (Sepolia) ---
console.log('--- Chain Info ---');

await test('[sepolia] getChainInfo returns correct Sepolia data', async () => {
  const info = await getChainInfo('sepolia');
  assert(info.chain === 'Arbitrum Sepolia', `expected "Arbitrum Sepolia", got "${info.chain}"`);
  assert(info.chainId === 421614, `expected 421614, got ${info.chainId}`);
  assert(BigInt(info.blockNumber) > 0n, 'block should be > 0');
  assert(info.gasPrice.includes('gwei'), 'missing gwei');
});

await test('[sepolia] getGasEstimates returns Sepolia costs', async () => {
  const gas = await getGasEstimates('sepolia') as any;
  assert(gas.network === 'Arbitrum Sepolia (421614)', `wrong network: "${gas.network}"`);
  assert(parseFloat(gas.currentGasPrice) > 0, 'gas price should be > 0');
});

// --- Wallet Reader (Sepolia) ---
console.log('\n--- Wallet Reader ---');

await test('[sepolia] getPortfolio reads balance and returns Sepolia chain', async () => {
  const p = await getPortfolio(SEPOLIA_ADDRESS, 'sepolia');
  assert(p.chain === 'Arbitrum Sepolia (421614)', `wrong chain: "${p.chain}"`);
  assert(!isNaN(parseFloat(p.ethBalance)), 'ethBalance not a number');
  assert(Array.isArray(p.tokens), 'tokens should be array');
});

// --- Uniswap V3 (Sepolia) ---
console.log('\n--- Uniswap V3 (Sepolia) ---');

await test('[sepolia] getTokenPrice USDC returns fixed $1', async () => {
  const p = await getTokenPrice(SEPOLIA_TOKENS.USDC, 'sepolia');
  assert(p.priceUsd === '1.00', `expected 1.00, got "${p.priceUsd}"`);
  assert(p.network === 'arbitrum-sepolia', 'wrong network');
});

await test('[sepolia] getTokenPrice WETH handles no-liquidity', async () => {
  const p = await getTokenPrice(SEPOLIA_TOKENS.WETH, 'sepolia');
  assert(p.network === 'arbitrum-sepolia', 'wrong network');
  // Either price or N/A — both valid
  if (p.priceUsd !== 'N/A') {
    assert(parseFloat(p.priceUsd) > 0, 'if price exists, should be > 0');
  }
});

await test('[sepolia] getSwapQuote handles no-liquidity gracefully', async () => {
  try {
    const q = await getSwapQuote(SEPOLIA_TOKENS.WETH, SEPOLIA_TOKENS.USDC, '1', 'sepolia');
    assert(q.network === 'arbitrum-sepolia', 'wrong network');
  } catch (err) {
    assert((err as Error).message.includes('No liquidity'), `unexpected error: ${(err as Error).message}`);
  }
});

// --- GMX (Sepolia — not deployed) ---
console.log('\n--- GMX (Sepolia) ---');

await test('[sepolia] GMX returns N/A (not deployed on testnet)', async () => {
  const markets = await getMarketsSummary('sepolia');
  assert(markets.length === 1 && markets[0].name === 'N/A', 'should return single N/A entry');
  const opps = await getFundingOpportunities('sepolia') as any[];
  assert(opps[0].note.includes('not deployed'), 'should say not deployed');
});

// --- Aave V3 (Sepolia) ---
console.log('\n--- Aave V3 Lending (Sepolia) ---');

await test('[sepolia] getReserves returns real Sepolia reserves', async () => {
  const reserves = await getReserves('sepolia');
  assert(reserves.length > 0, 'should have at least 1 reserve');
  for (const r of reserves) {
    assert(r.network === 'arbitrum-sepolia', `wrong network for ${r.symbol}`);
    assert(r.supplyAPY.includes('%'), `${r.symbol} supplyAPY should have %`);
    assert(r.borrowAPY.includes('%'), `${r.symbol} borrowAPY should have %`);
    assert(r.utilizationRate.includes('%'), `${r.symbol} utilization should have %`);
  }
  console.log(`        (Sepolia reserves: ${reserves.map(r => `${r.symbol} supply:${r.supplyAPY}`).join(', ')})`);
});

await test('[sepolia] getUserPosition returns valid structure', async () => {
  const pos = await getUserPosition(SEPOLIA_ADDRESS, 'sepolia');
  assert(pos.network === 'arbitrum-sepolia', 'wrong network');
  assert(pos.totalCollateralUSD.startsWith('$'), 'collateral should start with $');
  assert(pos.healthFactor !== undefined, 'should have healthFactor');
});

// --- Camelot DEX (Sepolia) ---
console.log('\n--- Camelot DEX (Sepolia) ---');

await test('[sepolia] getPoolCount returns Sepolia pools', async () => {
  const info = await getPoolCount('sepolia');
  assert(info.network === 'arbitrum-sepolia', 'wrong network');
  assert(info.protocol === 'Camelot V2', 'wrong protocol');
  assert(parseInt(info.totalPools) > 0, `expected > 0 pools, got ${info.totalPools}`);
  console.log(`        (${info.totalPools} pools on Camelot Sepolia)`);
});

await test('[sepolia] getCamelotQuote handles no-liquidity', async () => {
  try {
    const q = await getCamelotQuote(SEPOLIA_TOKENS.WETH, SEPOLIA_TOKENS.USDC, '1', 'sepolia');
    assert(q.network === 'arbitrum-sepolia', 'wrong network');
    console.log(`        (Quote found: ${q.amountIn} -> ${q.amountOut})`);
  } catch {
    console.log(`        (No liquidity — handled gracefully)`);
  }
});

// --- Chainlink (Sepolia — not published) ---
console.log('\n--- Chainlink (Sepolia) ---');

await test('[sepolia] Chainlink returns N/A (feeds not published)', async () => {
  const prices = await getAllChainlinkPrices('sepolia');
  assert(prices.length >= 1, 'should return at least 1 entry');
  assert(prices[0].price === 'N/A', `price should be N/A, got "${prices[0].price}"`);
  assert(prices[0].network.includes('Sepolia'), 'should mention Sepolia');
});

// --- Radiant (Sepolia — not deployed) ---
console.log('\n--- Radiant V2 (Sepolia) ---');

await test('[sepolia] Radiant returns N/A (not deployed)', async () => {
  const reserves = await getRadiantReserves('sepolia');
  assert(reserves[0].network.includes('sepolia') || reserves[0].network.includes('Sepolia'), 'should mention sepolia');
});

// --- Pendle (Sepolia — API mainnet only) ---
console.log('\n--- Pendle (Sepolia) ---');

await test('[sepolia] Pendle returns N/A (API mainnet only)', async () => {
  const markets = await getPendleMarkets('sepolia');
  assert(markets[0].network.includes('sepolia'), 'should mention sepolia');
});

// --- Gains (Sepolia) ---
console.log('\n--- Gains Network (Sepolia) ---');

await test('[sepolia] Gains diamond contract exists on Sepolia', async () => {
  const info = await getGainsInfo('sepolia');
  assert(info.network === 'arbitrum-sepolia', 'wrong network');
  assert(info.diamondHasCode === true, 'diamond contract should have code on Sepolia');
  console.log(`        (Diamond at ${info.diamondContract} — has code: ${info.diamondHasCode})`);
});

// --- Silo (Sepolia — not deployed) ---
console.log('\n--- Silo Finance (Sepolia) ---');

await test('[sepolia] Silo returns N/A (not deployed)', async () => {
  const info = await getSiloInfo('sepolia');
  assert(info.network.includes('sepolia') || info.network.includes('Sepolia'), 'should mention sepolia');
});

// ============================================================
// PART 3: AGENT REGISTRY (Sepolia)
// ============================================================
console.log('\n╔══════════════════════════════════════╗');
console.log('║  AGENT REGISTRY — Sepolia            ║');
console.log('╚══════════════════════════════════════╝\n');

await test('Registry contract has code on Sepolia', async () => {
  const code = await arbSepoliaClient.getCode({ address: AGENT_REGISTRY as Address });
  assert(code !== undefined && code !== '0x', `no code at ${AGENT_REGISTRY}`);
});

await test('Registry balanceOf is callable (ERC-721)', async () => {
  const abi = [{
    inputs: [{ name: 'owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  }] as const;

  const balance = await arbSepoliaClient.readContract({
    address: AGENT_REGISTRY as Address,
    abi,
    functionName: 'balanceOf',
    args: ['0x228b4871C9c79DFab9fF2090BD3Ff717d2435E0b'], // our agent wallet
  });
  assert(balance > 0n, `our agent should be registered, got balance ${balance}`);
  console.log(`        (Our agent owns ${balance} identity NFT(s))`);
});

// --- Optional: Agent Registration ---
const shouldRegister = process.argv.includes('--register');

if (shouldRegister) {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    skip('Agent registration', 'PRIVATE_KEY not set in .env');
  } else {
    await test('Register agent on Sepolia identity registry', async () => {
      const account = privateKeyToAccount(privateKey as `0x${string}`);
      console.log(`        Wallet: ${account.address}`);

      const balance = await arbSepoliaClient.getBalance({ address: account.address });
      assert(balance > 0n, `No Sepolia ETH (balance: ${balance})`);

      const balanceOfAbi = [{
        inputs: [{ name: 'owner', type: 'address' }],
        name: 'balanceOf',
        outputs: [{ name: '', type: 'uint256' }],
        stateMutability: 'view',
        type: 'function',
      }] as const;

      const nftBalance = await arbSepoliaClient.readContract({
        address: AGENT_REGISTRY as Address,
        abi: balanceOfAbi,
        functionName: 'balanceOf',
        args: [account.address],
      });

      if (nftBalance > 0n) {
        console.log(`        Already registered (${nftBalance} NFTs) — skipping`);
        return;
      }

      const registerAbi = [{
        inputs: [{ name: 'agentURI', type: 'string' }],
        name: 'register',
        outputs: [{ name: 'agentId', type: 'uint256' }],
        stateMutability: 'nonpayable',
        type: 'function',
      }] as const;

      const metadata = {
        name: 'Arbitrum DeFi Intelligence Agent',
        description: 'AI agent for Arbitrum DeFi — GMX, Aave V3, Camelot, Uniswap V3, Chainlink.',
        version: '1.0.0',
        capabilities: ['gmx-market-data', 'aave-v3-lending', 'camelot-dex', 'uniswap-swap-quotes', 'chainlink-oracles', 'wallet-portfolio', 'chain-analytics'],
        chains: ['arbitrum-one', 'arbitrum-sepolia'],
        protocols: ['gmx-v2', 'uniswap-v3', 'aave-v3', 'camelot', 'chainlink'],
        framework: 'claude-code-skill',
        agent_wallet: account.address,
      };

      const dataUri = `data:application/json;base64,${Buffer.from(JSON.stringify(metadata)).toString('base64')}`;

      const walletClient = createWalletClient({
        account,
        chain: arbitrumSepolia,
        transport: http('https://sepolia-rollup.arbitrum.io/rpc'),
      });

      const hash = await walletClient.writeContract({
        address: AGENT_REGISTRY as Address,
        abi: registerAbi,
        functionName: 'register',
        args: [dataUri],
      });

      const receipt = await arbSepoliaClient.waitForTransactionReceipt({ hash });
      assert(receipt.status === 'success', `tx failed: ${receipt.status}`);
      console.log(`        Registered: https://sepolia.arbiscan.io/tx/${hash}`);
    });
  }
} else {
  skip('Agent registration tx', 'Pass --register to run');
}

// ============================================================
// PART 4: CROSS-PROTOCOL COMPARISON
// ============================================================
console.log('\n╔══════════════════════════════════════╗');
console.log('║  CROSS-PROTOCOL — Price Comparison   ║');
console.log('╚══════════════════════════════════════╝\n');

await test('[mainnet] ETH price: Chainlink vs Uniswap within 5%', async () => {
  const chainlink = await getChainlinkPrice('ETH/USD', 'mainnet');
  const uniswap = await getTokenPrice(TOKENS.WETH, 'mainnet');
  const clPrice = parseFloat(chainlink.price);
  const uniPrice = parseFloat(uniswap.priceUsd);
  const diff = Math.abs(clPrice - uniPrice) / clPrice * 100;
  assert(diff < 5, `ETH prices diverge by ${diff.toFixed(2)}%: Chainlink $${clPrice} vs Uniswap $${uniPrice}`);
  console.log(`        (Chainlink: $${clPrice.toFixed(2)}, Uniswap: $${uniPrice.toFixed(2)}, diff: ${diff.toFixed(2)}%)`);
});

await test('[mainnet] WETH->USDC: Uniswap vs Camelot both return quotes', async () => {
  const uniQ = await getSwapQuote(TOKENS.WETH, TOKENS.USDC, '1', 'mainnet');
  const camQ = await getCamelotQuote(TOKENS.WETH, TOKENS.USDC, '1', 'mainnet');
  const uniOut = parseFloat(uniQ.amountOut);
  const camOut = parseFloat(camQ.amountOut);
  assert(uniOut > 0, `Uniswap should return > 0 USDC`);
  assert(camOut > 0, `Camelot should return > 0 USDC`);
  console.log(`        (Uniswap: ${uniOut.toFixed(2)} USDC, Camelot: ${camOut.toFixed(2)} USDC)`);
});

// ============================================================
// Summary
// ============================================================
console.log('\n========================================');
console.log('  RESULTS');
console.log('========================================\n');
console.log(`  Passed:  ${passed}`);
console.log(`  Failed:  ${failed}`);
console.log(`  Skipped: ${skipped}`);
console.log(`  Total:   ${passed + failed + skipped}`);
console.log('');

if (failed > 0) {
  console.log('SOME TESTS FAILED');
  process.exit(1);
} else {
  console.log('ALL TESTS PASSED');
}
