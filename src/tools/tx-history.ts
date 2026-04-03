import { getHistory, clearHistory } from '../lib/history.js';

// CLI entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const action = args[0] || 'list';

  if (action === 'clear') {
    clearHistory();
    console.log('Transaction history cleared.');
  } else {
    const network = args.find(a => a === 'sepolia' || a === 'mainnet');
    const protocol = args.find(a => ['aave-v3', 'uniswap-v3', 'camelot-v2', 'erc20', 'native'].includes(a));
    const txAction = args.find(a => ['swap', 'supply', 'withdraw', 'borrow', 'repay', 'transfer', 'transfer-eth', 'approve'].includes(a));

    const history = getHistory({
      network: network ? (network === 'sepolia' ? 'arbitrum-sepolia' : 'arbitrum-one') : undefined,
      protocol,
      action: txAction,
    });

    if (history.length === 0) {
      console.log('No transactions found.');
    } else {
      console.log(JSON.stringify(history, null, 2));
    }
  }
}

export { getHistory, clearHistory };
