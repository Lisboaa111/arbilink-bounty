// ============================================================
// Network type
// ============================================================
export type Network = 'mainnet' | 'sepolia';

// ============================================================
// Arbitrum One (mainnet) token addresses
// ============================================================
export const TOKENS = {
  WETH: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1',
  USDC: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
  USDT: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
  ARB: '0x912CE59144191C1204E64559FE8253a0e49E6548',
  GMX: '0xfc5A1A6EB076a2C7aD06eD22C90d7E710E35ad0a',
  WBTC: '0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f',
  LINK: '0xf97f4df75117a78c1A5a0DBb814Af92458539FB4',
  UNI: '0xFa7F8980b0f1E64A2062791cc3b0871572f1F7f0',
  DAI: '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1',
  RDNT: '0x3082cc23568ea640225c2467653db90e9250aaa0',
} as const;

// ============================================================
// Arbitrum Sepolia token addresses
// ============================================================
export const SEPOLIA_TOKENS = {
  WETH: '0x2836ae2ea2c013acd38028fd0c77b92cccfa2ee4',
  USDC: '0xf3c3351d6bd0098eeb33ca8f830faf2a141ea2e1',
  UNI: '0x4064dcc3a9de3e8b8de6c080740f1dea7b1aff63',
} as const;

// ============================================================
// Token metadata (shared — keyed by address)
// ============================================================
export const TOKEN_DECIMALS: Record<string, number> = {
  // Mainnet
  [TOKENS.WETH]: 18,
  [TOKENS.USDC]: 6,
  [TOKENS.USDT]: 6,
  [TOKENS.ARB]: 18,
  [TOKENS.GMX]: 18,
  [TOKENS.WBTC]: 8,
  [TOKENS.LINK]: 18,
  [TOKENS.UNI]: 18,
  [TOKENS.DAI]: 18,
  [TOKENS.RDNT]: 18,
  // Sepolia
  [SEPOLIA_TOKENS.WETH]: 18,
  [SEPOLIA_TOKENS.USDC]: 6,
  [SEPOLIA_TOKENS.UNI]: 18,
};

export const TOKEN_NAMES: Record<string, string> = {
  // Mainnet
  [TOKENS.WETH]: 'WETH',
  [TOKENS.USDC]: 'USDC',
  [TOKENS.USDT]: 'USDT',
  [TOKENS.ARB]: 'ARB',
  [TOKENS.GMX]: 'GMX',
  [TOKENS.WBTC]: 'WBTC',
  [TOKENS.LINK]: 'LINK',
  [TOKENS.UNI]: 'UNI',
  [TOKENS.DAI]: 'DAI',
  [TOKENS.RDNT]: 'RDNT',
  // Sepolia
  [SEPOLIA_TOKENS.WETH]: 'WETH',
  [SEPOLIA_TOKENS.USDC]: 'USDC',
  [SEPOLIA_TOKENS.UNI]: 'UNI',
};

// ============================================================
// Uniswap V3 contract addresses
// ============================================================
export const UNISWAP = {
  QUOTER_V2: '0x61fFE014bA17989E743c5F6cB21bF9697530B21e',
  ROUTER: '0xE592427A0AEce92De3Edee1F18E0157C05861564',
} as const;

export const SEPOLIA_UNISWAP = {
  QUOTER_V2: '0x2779a0CC1c3e0E44D2542EC3e79e3864Ae93Ef0B',
  ROUTER: '0x101F443B4d1b059569D643917553c771E1b9663E',
  FACTORY: '0x248AB79Bbb9bC29bB72f7Cd42F17e054Fc40188e',
} as const;

// ============================================================
// GMX API (mainnet only — no Sepolia deployment)
// ============================================================
export const GMX_API_BASE = 'https://arbitrum-api.gmxinfra.io';

// ============================================================
// Aave V3 contract addresses
// ============================================================
export const AAVE = {
  POOL: '0x794a61358d6845594f94dc1db02a252b5b4814ad',
  POOL_DATA_PROVIDER: '0x69FA688f1Dc47d4B5d8029D5a35FB7a548310654',
} as const;

export const SEPOLIA_AAVE = {
  POOL: '0xBfC91D59fdAA134A4ED45f7B584cAf96D7792Eff',
  POOL_DATA_PROVIDER: '0x12373B5085e3b42D42C1D4ABF3B3Cf4Df0E0Fa01',
} as const;

// ============================================================
// Camelot DEX contract addresses (Arbitrum-native)
// ============================================================
export const CAMELOT = {
  ROUTER_V2: '0xc873fecbd354f5a56e00e710b90ef4201db2448d',
  FACTORY_V2: '0x6EcCab422D763aC031210895C81787E87B43A652',
} as const;

export const SEPOLIA_CAMELOT = {
  ROUTER_V2: '0x171B925C51565F5D2a7d8C494ba3188D304EFD93',
  FACTORY_V2: '0x18E621B64d7808c3C47bccbbD7485d23F257D26f',
} as const;

// ============================================================
// Chainlink Price Feeds (mainnet only — Sepolia feeds not published)
// ============================================================
export const CHAINLINK_FEEDS: Record<string, string> = {
  'ETH/USD': '0x639Fe6ab55C921f74e7fac1ee960C0B6293ba612',
  'BTC/USD': '0x6ce185860a4963106506C203335A2910413708e9',
  'ARB/USD': '0xb2A824043730FE05F3DA2efaFa1CBbe83fa548D6',
  'LINK/USD': '0x86E53CF1B870786351Da77A57575e79CB55812CB',
  'USDC/USD': '0x50834F3163758fcC1Df9973b6e91f0F0F0434aD3',
  'DAI/USD': '0xc5C8E77B397E531B8EC06BFb0048328B30E9eCfB',
  'GMX/USD': '0xDB98056FecFff59D032aB628337A4887110df3dB',
  'UNI/USD': '0x9C917083fDb403ab5ADbEC26Ee294f6EcAda2720',
};

// ============================================================
// Radiant Capital V2 (Arbitrum-native lending — Aave V2 fork)
// ============================================================
export const RADIANT = {
  LENDING_POOL: '0x2032b9a8e9f7e76768ca9271003d3e43e1616b1f',
  RDNT_TOKEN: '0x3082cc23568ea640225c2467653db90e9250aaa0',
} as const;

// ============================================================
// Pendle Finance (yield tokenization — REST API)
// ============================================================
export const PENDLE_API_BASE = 'https://api-v2.pendle.finance/core';

// ============================================================
// Gains Network / gTrade (Arbitrum-native perp DEX)
// ============================================================
export const GAINS = {
  GNS_TOKEN: '0x18c11FD286C5EC11c3b683Caa813B77f5163A122',
} as const;

export const SEPOLIA_GAINS = {
  DIAMOND: '0xd659a15812064C79E189fd950A189b15c75d3186',
} as const;

// ============================================================
// Silo Finance (isolated lending markets)
// ============================================================
export const SILO = {
  FACTORY: '0xf7dc975C96B434D436b9bF45E7a45c95F0521442',
  SILO_TOKEN: '0x0341c0c0ec423328621788d4854119b97f44e391',
} as const;

// ============================================================
// Agent Registry (Arbitrum Sepolia)
// ============================================================
export const AGENT_REGISTRY = '0x8004A818BFB912233c491871b3d84c89A494BD9e';

// ============================================================
// Helpers — get addresses for a given network
// ============================================================
export function getTokens(network: Network) {
  return network === 'sepolia' ? SEPOLIA_TOKENS : TOKENS;
}

export function getUniswap(network: Network) {
  return network === 'sepolia' ? SEPOLIA_UNISWAP : UNISWAP;
}

export function getDefaultTokenList(network: Network): string[] {
  if (network === 'sepolia') {
    return Object.values(SEPOLIA_TOKENS);
  }
  return Object.values(TOKENS);
}

export function getAave(network: Network) {
  return network === 'sepolia' ? SEPOLIA_AAVE : AAVE;
}

export function getCamelot(network: Network) {
  return network === 'sepolia' ? SEPOLIA_CAMELOT : CAMELOT;
}

// ============================================================
// ABIs
// ============================================================
export const ERC20_ABI = [
  {
    inputs: [{ name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'symbol',
    outputs: [{ name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Aave V3 PoolDataProvider
export const AAVE_DATA_PROVIDER_ABI = [
  {
    inputs: [],
    name: 'getAllReservesTokens',
    outputs: [{ components: [{ name: 'symbol', type: 'string' }, { name: 'tokenAddress', type: 'address' }], name: '', type: 'tuple[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ name: 'asset', type: 'address' }],
    name: 'getReserveData',
    outputs: [
      { name: 'unbacked', type: 'uint256' },
      { name: 'accruedToTreasuryScaled', type: 'uint256' },
      { name: 'totalAToken', type: 'uint256' },
      { name: 'totalStableDebt', type: 'uint256' },
      { name: 'totalVariableDebt', type: 'uint256' },
      { name: 'liquidityRate', type: 'uint256' },
      { name: 'variableBorrowRate', type: 'uint256' },
      { name: 'stableBorrowRate', type: 'uint256' },
      { name: 'averageStableBorrowRate', type: 'uint256' },
      { name: 'liquidityIndex', type: 'uint256' },
      { name: 'variableBorrowIndex', type: 'uint256' },
      { name: 'lastUpdateTimestamp', type: 'uint40' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Aave V3 Pool
export const AAVE_POOL_ABI = [
  {
    inputs: [{ name: 'user', type: 'address' }],
    name: 'getUserAccountData',
    outputs: [
      { name: 'totalCollateralBase', type: 'uint256' },
      { name: 'totalDebtBase', type: 'uint256' },
      { name: 'availableBorrowsBase', type: 'uint256' },
      { name: 'currentLiquidationThreshold', type: 'uint256' },
      { name: 'ltv', type: 'uint256' },
      { name: 'healthFactor', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Camelot V2 Factory
export const CAMELOT_FACTORY_ABI = [
  {
    inputs: [],
    name: 'allPairsLength',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ name: 'tokenA', type: 'address' }, { name: 'tokenB', type: 'address' }],
    name: 'getPair',
    outputs: [{ name: 'pair', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Camelot V2 Router
export const CAMELOT_ROUTER_ABI = [
  {
    inputs: [{ name: 'amountIn', type: 'uint256' }, { name: 'path', type: 'address[]' }],
    name: 'getAmountsOut',
    outputs: [{ name: 'amounts', type: 'uint256[]' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Chainlink AggregatorV3Interface
export const CHAINLINK_AGGREGATOR_ABI = [
  {
    inputs: [],
    name: 'latestRoundData',
    outputs: [
      { name: 'roundId', type: 'uint80' },
      { name: 'answer', type: 'int256' },
      { name: 'startedAt', type: 'uint256' },
      { name: 'updatedAt', type: 'uint256' },
      { name: 'answeredInRound', type: 'uint80' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'description',
    outputs: [{ name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Radiant V2 LendingPool (Aave V2 fork)
export const RADIANT_POOL_ABI = [
  {
    inputs: [{ name: 'user', type: 'address' }],
    name: 'getUserAccountData',
    outputs: [
      { name: 'totalCollateralETH', type: 'uint256' },
      { name: 'totalDebtETH', type: 'uint256' },
      { name: 'availableBorrowsETH', type: 'uint256' },
      { name: 'currentLiquidationThreshold', type: 'uint256' },
      { name: 'ltv', type: 'uint256' },
      { name: 'healthFactor', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getReservesList',
    outputs: [{ name: '', type: 'address[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ name: 'asset', type: 'address' }],
    name: 'getReserveData',
    outputs: [{
      components: [
        { name: 'configuration', type: 'uint256' },
        { name: 'liquidityIndex', type: 'uint128' },
        { name: 'variableBorrowIndex', type: 'uint128' },
        { name: 'currentLiquidityRate', type: 'uint128' },
        { name: 'currentVariableBorrowRate', type: 'uint128' },
        { name: 'currentStableBorrowRate', type: 'uint128' },
        { name: 'lastUpdateTimestamp', type: 'uint40' },
        { name: 'aTokenAddress', type: 'address' },
        { name: 'stableDebtTokenAddress', type: 'address' },
        { name: 'variableDebtTokenAddress', type: 'address' },
        { name: 'interestRateStrategyAddress', type: 'address' },
        { name: 'id', type: 'uint8' },
      ],
      name: '',
      type: 'tuple',
    }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Silo Factory
export const SILO_FACTORY_ABI = [
  {
    inputs: [],
    name: 'getNumberOfSilos',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// ERC20 approve + transfer (write)
export const ERC20_WRITE_ABI = [
  {
    inputs: [{ name: 'spender', type: 'address' }, { name: 'amount', type: 'uint256' }],
    name: 'approve',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ name: 'to', type: 'address' }, { name: 'amount', type: 'uint256' }],
    name: 'transfer',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ name: 'owner', type: 'address' }, { name: 'spender', type: 'address' }],
    name: 'allowance',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// Uniswap V3 SwapRouter exactInputSingle
export const UNISWAP_ROUTER_ABI = [
  {
    inputs: [{
      components: [
        { name: 'tokenIn', type: 'address' },
        { name: 'tokenOut', type: 'address' },
        { name: 'fee', type: 'uint24' },
        { name: 'recipient', type: 'address' },
        { name: 'deadline', type: 'uint256' },
        { name: 'amountIn', type: 'uint256' },
        { name: 'amountOutMinimum', type: 'uint256' },
        { name: 'sqrtPriceLimitX96', type: 'uint160' },
      ],
      name: 'params',
      type: 'tuple',
    }],
    name: 'exactInputSingle',
    outputs: [{ name: 'amountOut', type: 'uint256' }],
    stateMutability: 'payable',
    type: 'function',
  },
] as const;

// Camelot V2 Router swap
export const CAMELOT_ROUTER_WRITE_ABI = [
  {
    inputs: [
      { name: 'amountIn', type: 'uint256' },
      { name: 'amountOutMin', type: 'uint256' },
      { name: 'path', type: 'address[]' },
      { name: 'to', type: 'address' },
      { name: 'referrer', type: 'address' },
      { name: 'deadline', type: 'uint256' },
    ],
    name: 'swapExactTokensForTokensSupportingFeeOnTransferTokens',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

// Aave V3 Pool (write)
export const AAVE_POOL_WRITE_ABI = [
  {
    inputs: [
      { name: 'asset', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'onBehalfOf', type: 'address' },
      { name: 'referralCode', type: 'uint16' },
    ],
    name: 'supply',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'asset', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'to', type: 'address' },
    ],
    name: 'withdraw',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'asset', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'interestRateMode', type: 'uint256' },
      { name: 'referralCode', type: 'uint16' },
      { name: 'onBehalfOf', type: 'address' },
    ],
    name: 'borrow',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'asset', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'interestRateMode', type: 'uint256' },
      { name: 'onBehalfOf', type: 'address' },
    ],
    name: 'repay',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

export const QUOTER_V2_ABI = [
  {
    inputs: [
      {
        components: [
          { name: 'tokenIn', type: 'address' },
          { name: 'tokenOut', type: 'address' },
          { name: 'amountIn', type: 'uint256' },
          { name: 'fee', type: 'uint24' },
          { name: 'sqrtPriceLimitX96', type: 'uint160' },
        ],
        name: 'params',
        type: 'tuple',
      },
    ],
    name: 'quoteExactInputSingle',
    outputs: [
      { name: 'amountOut', type: 'uint256' },
      { name: 'sqrtPriceX96After', type: 'uint160' },
      { name: 'initializedTicksCrossed', type: 'uint32' },
      { name: 'gasEstimate', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;
