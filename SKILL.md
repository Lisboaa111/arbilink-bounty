---
name: arbitrum-defi
description: >-
  Arbitrum DeFi intelligence and execution toolkit. Works on both Arbitrum One
  (mainnet) and Arbitrum Sepolia (testnet). 12 tools: 8 read-only (GMX markets,
  Aave V3 lending, Camelot DEX, Chainlink oracles, Uniswap V3, wallet reader,
  token prices, chain info) + 4 write tools (swap execution on Uniswap/Camelot,
  Aave supply/withdraw/borrow/repay, token transfers, transaction history).
  Use when the user asks about Arbitrum DeFi, wants to execute swaps, manage
  lending positions, transfer tokens, or check transaction history.
allowed-tools: Bash(npx tsx *)
---

# Arbitrum DeFi Intelligence

12 CLI tools (8 read + 4 write) for DeFi on **Arbitrum One** (42161) and **Arbitrum Sepolia** (421614). Every tool outputs JSON to stdout.

**IMPORTANT — Write actions:** Tools 9-11 execute real on-chain transactions using the private key in `.env`. Always confirm with the user before running write commands. All transactions are logged to `tx-history.json`.

## Network Selection

All tools default to **mainnet**. Add `--sepolia` to use the testnet:

```bash
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chain-info.ts             # mainnet
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chain-info.ts --sepolia    # testnet
```

**Important:** All commands must be run from the skill's install directory. All tools require `node_modules` — if missing, run `npm install` first.

**Note on Sepolia:** Uniswap V3 contracts are deployed on Sepolia but most pools have no liquidity, so price/quote tools will return `N/A` or "No liquidity" errors. This is expected. GMX is not deployed on Sepolia at all.

---

## Tools

### 1. GMX Markets

Fetches all GMX v2 perpetual markets from the GMX REST API. Returns open interest, funding rates, and available liquidity for every listed market. **Mainnet only** — returns a clear "not deployed" message on Sepolia.

```bash
# All markets sorted by total open interest (highest first)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/gmx-markets.ts summary

# Top 10 funding rate opportunities (highest spread between long/short rates)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/gmx-markets.ts funding

# Sepolia: returns explanation that GMX is not deployed on testnet
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/gmx-markets.ts summary --sepolia
```

**`summary` output:** name, marketToken, longOI, shortOI, totalOI, oiImbalance, longFundingRatePerHour, shortFundingRatePerHour, availableLiquidityLong, availableLiquidityShort, network

**`funding` output:** name, longFundingPerHour, shortFundingPerHour, spreadPerHour, signal

**Use when:** User asks about GMX markets, perpetual trading, funding rates, open interest, or trading opportunities.

---

### 2. Wallet Reader

Reads ETH and ERC-20 token balances for any address.

- **Mainnet:** checks WETH, USDC, USDT, ARB, GMX, WBTC, LINK, UNI, DAI (9 tokens)
- **Sepolia:** checks WETH, USDC, UNI (3 tokens — only ones deployed on testnet)

```bash
# Mainnet
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/wallet-reader.ts 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045

# Sepolia
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/wallet-reader.ts 0xYourAddress --sepolia
```

**Output:** address, ethBalance, tokens (array of {symbol, address, balance, rawBalance}), chain

**Use when:** User asks about wallet balances, portfolio, or token holdings on Arbitrum.

---

### 3. Token Prices

Fetches live USD prices by quoting 1 unit of each token against USDC via the Uniswap V3 QuoterV2 contract. Fully on-chain — no external price API.

- **Mainnet QuoterV2:** `0x61fFE014bA17989E743c5F6cB21bF9697530B21e`
- **Sepolia QuoterV2:** `0x2779a0CC1c3e0E44D2542EC3e79e3864Ae93Ef0B`

```bash
# All major tokens (mainnet: WETH, WBTC, ARB, GMX, LINK, UNI)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/token-prices.ts

# Sepolia (WETH only — limited token set)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/token-prices.ts --sepolia

# Specific token by address
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/token-prices.ts 0x912CE59144191C1204E64559FE8253a0e49E6548
```

**Output:** symbol, address, priceUsd, source, network

**Use when:** User asks about token prices or needs USD values.

---

### 4. Uniswap Swap Quotes

Simulates a swap on Uniswap V3. Read-only call to QuoterV2 — no wallet needed. Tries fee tiers 0.3%, 0.05%, 1%, 0.01% and returns the best quote.

```bash
# Default: 1 WETH -> USDC (mainnet)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/uniswap-quotes.ts

# Custom swap (mainnet)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/uniswap-quotes.ts 0x82aF49447D8a07e3bd95BD0d56f35241523fBab1 0xaf88d065e77c8cC2239327C5EDb3A432268e5831 2.5

# Sepolia (uses testnet token addresses + QuoterV2 automatically)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/uniswap-quotes.ts --sepolia
```

**Output:** tokenIn, tokenOut, amountIn, amountOut, effectivePrice, fee, gasEstimate, network

**Use when:** User asks "how much X for Y", wants swap estimates, or wants to compare rates.

---

### 5. Chain Info

Network status: block height, gas prices, estimated costs for common operations.

```bash
# Mainnet
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chain-info.ts
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chain-info.ts gas

# Sepolia
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chain-info.ts --sepolia
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chain-info.ts gas --sepolia
```

**`info` output:** chain, chainId, blockNumber, gasPrice, baseFee, latestBlockTimestamp, latestBlockTxCount

**`gas` output:** network, currentGasPrice, estimatedCosts (ethTransfer, erc20Transfer, uniswapSwap, contractDeploy)

**Use when:** User asks about network status, gas costs, chain health.

---

### 6. Aave V3 Lending

Reads Aave V3 lending protocol data: reserve rates (supply APY, borrow APY, utilization) and user positions (collateral, debt, health factor). Works on both networks.

- **Mainnet Pool:** `0x794a61358d6845594f94dc1db02a252b5b4814ad`
- **Sepolia Pool:** `0xBfC91D59fdAA134A4ED45f7B584cAf96D7792Eff`

```bash
# All reserve rates (supply APY, borrow APY, utilization)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-lending.ts reserves
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-lending.ts reserves --sepolia

# User position (collateral, debt, health factor)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-lending.ts user 0xADDRESS
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-lending.ts user 0xADDRESS --sepolia
```

**`reserves` output:** symbol, asset, totalSupplied, totalBorrowed, supplyAPY, borrowAPY, utilizationRate, network

**`user` output:** address, totalCollateralUSD, totalDebtUSD, availableBorrowUSD, ltv, liquidationThreshold, healthFactor, network

**Use when:** User asks about lending rates, borrowing costs, Aave positions, health factor, or yield from supplying assets.

---

### 7. Camelot DEX (Arbitrum-native)

Reads from Camelot V2, the largest Arbitrum-native DEX. Pool count and swap quotes. Works on both networks.

- **Mainnet Factory:** `0x6EcCab422D763aC031210895C81787E87B43A652`
- **Sepolia Factory:** `0x18E621B64d7808c3C47bccbbD7485d23F257D26f`

```bash
# Total pool count
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/camelot-dex.ts pools
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/camelot-dex.ts pools --sepolia

# Swap quote (tokenIn tokenOut amount)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/camelot-dex.ts quote 0x82aF49447D8a07e3bd95BD0d56f35241523fBab1 0xaf88d065e77c8cC2239327C5EDb3A432268e5831 1

# Check if a pair exists
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/camelot-dex.ts pair 0xTOKEN_A 0xTOKEN_B
```

**`pools` output:** totalPools, network, protocol

**`quote` output:** tokenIn, tokenOut, amountIn, amountOut, effectivePrice, protocol, network

**Use when:** User asks about Camelot DEX, Arbitrum-native trading, or wants to compare swap prices across DEXes.

---

### 8. Chainlink Price Feeds

Reads live oracle prices from Chainlink aggregator contracts on Arbitrum. More reliable than DEX quotes for price data. **Mainnet only** — Chainlink feed addresses not published for Sepolia.

Available feeds: ETH/USD, BTC/USD, ARB/USD, LINK/USD, USDC/USD, DAI/USD, GMX/USD

```bash
# All feed prices
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chainlink-prices.ts

# Specific feed
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chainlink-prices.ts ETH/USD

# Sepolia: returns N/A gracefully
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/chainlink-prices.ts --sepolia
```

**Output:** pair, price, decimals, updatedAt, feedAddress, network

**Use when:** User asks about token prices and wants reliable oracle data, or when comparing DEX prices against oracle prices.

---

## Token Address Reference

### Arbitrum One (Mainnet)

| Symbol | Address | Decimals |
|--------|---------|----------|
| WETH   | 0x82aF49447D8a07e3bd95BD0d56f35241523fBab1 | 18 |
| USDC   | 0xaf88d065e77c8cC2239327C5EDb3A432268e5831 | 6  |
| USDT   | 0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9 | 6  |
| ARB    | 0x912CE59144191C1204E64559FE8253a0e49E6548 | 18 |
| GMX    | 0xfc5A1A6EB076a2C7aD06eD22C90d7E710E35ad0a | 18 |
| WBTC   | 0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f | 8  |
| LINK   | 0xf97f4df75117a78c1A5a0DBb814Af92458539FB4 | 18 |
| UNI    | 0xFa7F8980b0f1E64A2062791cc3b0871572f1F7f0 | 18 |
| DAI    | 0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1 | 18 |

### Arbitrum Sepolia (Testnet)

| Symbol | Address | Decimals |
|--------|---------|----------|
| WETH   | 0x2836ae2ea2c013acd38028fd0c77b92cccfa2ee4 | 18 |
| USDC   | 0xf3c3351d6bd0098eeb33ca8f830faf2a141ea2e1 | 6  |
| UNI    | 0x4064dcc3a9de3e8b8de6c080740f1dea7b1aff63 | 18 |

---

## Write Tools (Require PRIVATE_KEY in .env)

**WARNING:** These tools execute real transactions. Always confirm with the user before running. All transactions are automatically logged to `tx-history.json`.

### 9. Swap Execute

Execute token swaps on Uniswap V3 or Camelot V2. Handles approval automatically. Gets a quote first, applies slippage tolerance, then executes.

```bash
# Swap on Uniswap V3 (1% default slippage)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/swap-execute.ts uniswap <tokenIn> <tokenOut> <amount> [--sepolia]

# Swap on Camelot V2 (2% default slippage)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/swap-execute.ts camelot <tokenIn> <tokenOut> <amount> [--sepolia]
```

**Output:** action, protocol, tokenIn, tokenOut, amountIn, txHash, blockNumber, network

**Use when:** User wants to execute a swap. Always quote first (tools 4 or 7) and show the expected output before executing.

---

### 10. Aave V3 Actions

Supply, withdraw, borrow, or repay on Aave V3. Handles token approval automatically.

```bash
# Supply tokens to Aave (earn interest)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-actions.ts supply <assetAddress> <amount> [--sepolia]

# Withdraw tokens from Aave (use 'max' for full withdrawal)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-actions.ts withdraw <assetAddress> <amount|max> [--sepolia]

# Borrow tokens from Aave (variable rate)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-actions.ts borrow <assetAddress> <amount> [--sepolia]

# Repay borrowed tokens (use 'max' for full repayment)
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/aave-actions.ts repay <assetAddress> <amount|max> [--sepolia]
```

**Output:** action, protocol, asset, amount, txHash, blockNumber, network

**Use when:** User wants to lend, borrow, or manage Aave positions. Always check rates first (tool 6) and show the user's position before executing.

---

### 11. Token Transfer

Send ETH or ERC-20 tokens to any address.

```bash
# Send ETH
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/token-transfer.ts eth <toAddress> <amount> [--sepolia]

# Send ERC-20 token
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/token-transfer.ts <tokenAddress> <toAddress> <amount> [--sepolia]
```

**Output:** action, token, amount, from, to, txHash, blockNumber, network

**Use when:** User wants to send tokens. Always confirm the recipient address and amount before executing.

---

### 12. Transaction History

View all past write actions. Stored locally in `tx-history.json`.

```bash
# List all transactions
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/tx-history.ts

# Filter by network
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/tx-history.ts sepolia

# Filter by protocol
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/tx-history.ts aave-v3

# Filter by action
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/tx-history.ts swap

# Clear history
cd ~/.claude/skills/arbitrum-defi && npx tsx src/tools/tx-history.ts clear
```

**Output:** Array of {id, timestamp, network, action, protocol, params, txHash, status, blockNumber, gasUsed}

**Use when:** User asks about past transactions, wants to review what was done, or needs a tx hash.

---

## Workflow Examples

### "What's my Arbitrum portfolio worth?"
1. Run `wallet-reader.ts` with the user's address
2. Run `token-prices.ts` to get USD prices
3. Multiply each balance by its price, sum for total value
4. Present formatted table

### "Check my testnet balances"
1. Run `wallet-reader.ts <address> --sepolia`
2. Report ETH + WETH/USDC/UNI balances on Sepolia

### "Where are the best funding rate opportunities on GMX?"
1. Run `gmx-markets.ts funding` (mainnet only)
2. Explain which markets have the biggest long/short imbalance
3. Note the signal direction

### "How much USDC would I get for 5 ETH?"
1. Run `uniswap-quotes.ts` with WETH, USDC, amount 5
2. Report amountOut, effective price, fee tier
3. Compare with `token-prices.ts` for slippage check

### "What are the best lending rates on Arbitrum?"
1. Run `aave-lending.ts reserves` to get all Aave V3 supply/borrow APYs
2. Sort by supply APY for best yield, or borrow APY for cheapest borrowing
3. Note utilization rates — high utilization = volatile rates

### "Is my Aave position safe?"
1. Run `aave-lending.ts user 0xADDRESS` to get health factor
2. Health factor > 1 = safe, < 1.5 = at risk, < 1 = liquidatable
3. Report collateral, debt, and available borrow capacity

### "Compare swap prices across Arbitrum DEXes"
1. Run `uniswap-quotes.ts` for Uniswap V3 quote
2. Run `camelot-dex.ts quote` for Camelot V2 quote
3. Run `chainlink-prices.ts` for oracle reference price
4. Compare effective prices and recommend the best venue

### "Swap 1 ETH for USDC on the best DEX"
1. Run `uniswap-quotes.ts` for Uniswap V3 quote
2. Run `camelot-dex.ts quote` for Camelot quote
3. Compare prices, tell user which is better
4. **Confirm with user** before executing
5. Run `swap-execute.ts uniswap` or `camelot` based on best price
6. Show tx hash and block number

### "Supply 100 USDC to Aave"
1. Run `aave-lending.ts reserves` to show current USDC supply APY
2. **Confirm with user** — "Supply 100 USDC at X% APY?"
3. Run `aave-actions.ts supply <USDC_ADDRESS> 100`
4. Show tx confirmation

### "What transactions have I done?"
1. Run `tx-history.ts` to list all transactions
2. Present formatted table with timestamps, actions, protocols, tx hashes

### "Is Arbitrum Sepolia working?"
1. Run `chain-info.ts --sepolia`
2. Check block timestamp is recent
3. Run `chain-info.ts gas --sepolia` for cost estimates
