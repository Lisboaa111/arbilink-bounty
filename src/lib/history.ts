import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HISTORY_FILE = join(__dirname, '..', '..', 'tx-history.json');

export interface TxRecord {
  id: number;
  timestamp: string;
  network: string;
  action: string;
  protocol: string;
  params: Record<string, string>;
  txHash: string;
  status: 'success' | 'failed' | 'pending';
  blockNumber?: string;
  gasUsed?: string;
  error?: string;
}

function loadHistory(): TxRecord[] {
  if (!existsSync(HISTORY_FILE)) return [];
  try {
    return JSON.parse(readFileSync(HISTORY_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function saveHistory(records: TxRecord[]) {
  writeFileSync(HISTORY_FILE, JSON.stringify(records, null, 2));
}

export function recordTx(entry: Omit<TxRecord, 'id' | 'timestamp'>): TxRecord {
  const history = loadHistory();
  const record: TxRecord = {
    id: history.length + 1,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  history.push(record);
  saveHistory(history);
  return record;
}

export function updateTx(txHash: string, update: Partial<TxRecord>) {
  const history = loadHistory();
  const idx = history.findIndex(r => r.txHash === txHash);
  if (idx >= 0) {
    history[idx] = { ...history[idx], ...update };
    saveHistory(history);
  }
}

export function getHistory(filter?: { network?: string; protocol?: string; action?: string }): TxRecord[] {
  let history = loadHistory();
  if (filter?.network) history = history.filter(r => r.network === filter.network);
  if (filter?.protocol) history = history.filter(r => r.protocol === filter.protocol);
  if (filter?.action) history = history.filter(r => r.action === filter.action);
  return history;
}

export function clearHistory() {
  saveHistory([]);
}
