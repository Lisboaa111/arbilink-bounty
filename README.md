# Arbitrum DeFi Intelligence Agent

> Agent registered on-chain: [view tx on Arbiscan](https://sepolia.arbiscan.io/tx/0x579b2e0c0466e8e4836dd254dbcd35b9c1ff32c5ace84314d603ccd29a1c0177)

A Claude Code skill and HTTP API that gives AI agents read and write access to DeFi across **9 Arbitrum protocols** on both mainnet and Sepolia testnet.

Built for the [ArbiLink Agentic Bounty](https://www.notion.so/arbitrumfoundation/ArbiLink-Challenge-Agentic-Bounty-32c90457c3268012b69efd3a5ee7ea46) — EthCC Cannes 2026.

## Protocols

| Protocol | Type | Read | Write | Sepolia |
|----------|------|------|-------|---------|
| [GMX v2](https://gmx.io) | Perp DEX | Markets, funding rates, OI | — | — |
| [Uniswap V3](https://uniswap.org) | DEX | Token prices, swap quotes | Swap execution | Limited |
| [Aave V3](https://aave.com) | Lending | Reserve rates, user positions | Supply, withdraw, borrow, repay | Yes |
| [Camelot](https://camelot.exchange) | DEX (Arbitrum-native) | Pool count, swap quotes, pair lookup | Swap execution | Yes |
| [Chainlink](https://chain.link) | Oracle | 8 price feeds (ETH, BTC, ARB, LINK, USDC, DAI, GMX, UNI) | — | — |
| [Radiant V2](https://radiant.capital) | Lending (Arbitrum-native) | Reserve rates, user positions | — | — |
| [Pendle](https://pendle.finance) | Yield tokenization | Markets, implied APY, liquidity | — | — |
| [Gains Network](https://gains.trade) | Perp DEX (Arbitrum-native) | GNS token supply, contract status | — | Yes |
| [Silo Finance](https://silo.finance) | Isolated lending | Factory status | — | — |

**16 tools total:** 12 read-only + 4 write (swap, Aave actions, token transfer, tx history).

## Quick Start

```bash
git clone <repo-url>
cd arbilink-cannes
npm install
```

### Read tools (no wallet needed)

```bash
npx tsx src/tools/chain-info.ts                 # Arbitrum block + gas
npx tsx src/tools/wallet-reader.ts 0xADDRESS    # Portfolio (9 tokens)
npx tsx src/tools/chainlink-prices.ts           # Oracle prices (ETH, BTC, ARB...)
npx tsx src/tools/token-prices.ts               # Uniswap V3 on-chain prices
npx tsx src/tools/uniswap-quotes.ts             # 1 WETH -> USDC quote
npx tsx src/tools/gmx-markets.ts summary        # GMX markets by OI
npx tsx src/tools/gmx-markets.ts funding        # Top funding rate spreads
npx tsx src/tools/aave-lending.ts reserves      # Aave V3 supply/borrow APYs
npx tsx src/tools/aave-lending.ts user 0xADDR   # Aave position + health factor
npx tsx src/tools/camelot-dex.ts pools          # Camelot pool count
npx tsx src/tools/camelot-dex.ts quote 0xWETH 0xUSDC 1
npx tsx src/tools/radiant-lending.ts reserves   # Radiant V2 lending rates
npx tsx src/tools/pendle-markets.ts markets     # Pendle yield markets
npx tsx src/tools/gains-trade.ts                # Gains Network info
npx tsx src/tools/silo-lending.ts               # Silo Finance info
```

Add `--sepolia` to any command for testnet.

### Write tools (needs `PRIVATE_KEY` in `.env`)

```bash
cp .env.example .env  # set PRIVATE_KEY=0x...

npx tsx src/tools/swap-execute.ts uniswap 0xWETH 0xUSDC 1 [--sepolia]
npx tsx src/tools/swap-execute.ts camelot 0xWETH 0xUSDC 1 [--sepolia]
npx tsx src/tools/aave-actions.ts supply 0xUSDC 100 [--sepolia]
npx tsx src/tools/aave-actions.ts withdraw 0xUSDC max [--sepolia]
npx tsx src/tools/aave-actions.ts borrow 0xUSDC 50 [--sepolia]
npx tsx src/tools/aave-actions.ts repay 0xUSDC max [--sepolia]
npx tsx src/tools/token-transfer.ts eth 0xTO 0.1 [--sepolia]
npx tsx src/tools/token-transfer.ts 0xTOKEN 0xTO 100 [--sepolia]
npx tsx src/tools/tx-history.ts                 # View all past transactions
npx tsx src/tools/tx-history.ts clear           # Clear history
```

All write actions are logged to `tx-history.json` with tx hash, block, gas used.

## Install as Claude Code Skill

```bash
git clone <repo-url> ~/.claude/skills/arbitrum-defi
cd ~/.claude/skills/arbitrum-defi && npm install
```

Claude Code auto-detects `SKILL.md` on next start. Ask it things like:
- "What are Aave lending rates on Arbitrum?"
- "Compare WETH/USDC swap price on Uniswap vs Camelot"
- "Check my Arbitrum portfolio"
- "What's the ETH price from Chainlink?"
- "Supply 100 USDC to Aave on Sepolia"

## HTTP API

```bash
npx tsx src/index.ts  # http://localhost:3000
```

Add `?network=sepolia` for testnet. Key endpoints:

| Endpoint | Description |
|----------|-------------|
| `/chain` | Block, gas price, timestamp |
| `/portfolio/:address` | Wallet balances |
| `/prices` | Uniswap V3 token prices |
| `/quote` | Uniswap V3 swap quote |
| `/markets` | GMX v2 markets |
| `/markets/funding` | GMX funding opportunities |
| `/aave/reserves` | Aave V3 lending rates |
| `/aave/user/:address` | Aave user position |
| `/camelot/pools` | Camelot pool count |
| `/camelot/quote` | Camelot swap quote |
| `/chainlink/prices` | Chainlink oracle prices |
| `/radiant/reserves` | Radiant V2 lending rates |
| `/radiant/user/:address` | Radiant user position |
| `/pendle/markets` | Pendle yield markets |
| `/gains/info` | Gains Network info |
| `/silo/info` | Silo Finance info |
| `/.well-known/agent-card.json` | A2A agent discovery |

## Tests

```bash
npx tsx tests/e2e-sepolia.ts              # 40 tests across both networks
npx tsx tests/e2e-sepolia.ts --register   # + agent registration test
```

Tests cover every protocol on both mainnet and Sepolia with strict assertions — real data validation, cross-protocol price comparison, graceful degradation for protocols without testnet deployments.

## Agent Registration

Registered on Arbitrum Sepolia ERC-8004 Identity Registry ([`0x8004A818BFB912233c491871b3d84c89A494BD9e`](https://sepolia.arbiscan.io/address/0x8004A818BFB912233c491871b3d84c89A494BD9e)).

```bash
npx tsx src/register-agent.ts  # needs PRIVATE_KEY with Sepolia ETH
```

Faucets: [quicknode](https://faucet.quicknode.com/arbitrum/sepolia) | [l2faucet](https://www.l2faucet.com/arbitrum) | [arbitrum.faucet.dev](https://arbitrum.faucet.dev/)

## Project Structure

```
SKILL.md                       # Claude Code skill definition
LICENSE                        # MIT
src/
  tools/                       # 16 CLI tools (each outputs JSON)
    chain-info.ts              # Block, gas, timestamps
    wallet-reader.ts           # ETH + ERC-20 balances
    token-prices.ts            # Uniswap V3 on-chain prices
    uniswap-quotes.ts          # Uniswap V3 swap quotes
    gmx-markets.ts             # GMX v2 perp market data
    aave-lending.ts            # Aave V3 reserve rates + user positions
    camelot-dex.ts             # Camelot V2 pools + quotes
    chainlink-prices.ts        # Chainlink oracle feeds
    radiant-lending.ts         # Radiant V2 lending rates
    pendle-markets.ts          # Pendle yield markets (REST API)
    gains-trade.ts             # Gains Network token + contract info
    silo-lending.ts            # Silo Finance factory info
    swap-execute.ts            # Execute swaps (Uniswap/Camelot)
    aave-actions.ts            # Aave supply/withdraw/borrow/repay
    token-transfer.ts          # Send ETH or ERC-20 tokens
    tx-history.ts              # View/clear transaction log
  lib/
    client.ts                  # viem public clients (mainnet + Sepolia)
    wallet.ts                  # Wallet client for write actions
    history.ts                 # Transaction history logger
    constants.ts               # All addresses, ABIs, token registries
  index.ts                     # Hono HTTP API server
  register-agent.ts            # ERC-8004 agent registration
tests/
  e2e-sepolia.ts               # 40 E2E tests (both networks)
```

## Tech Stack

[viem](https://viem.sh) for chain interaction, [Hono](https://hono.dev) for HTTP API, [tsx](https://tsx.is) for zero-config TypeScript execution. No build step.

## License

[MIT](LICENSE)
