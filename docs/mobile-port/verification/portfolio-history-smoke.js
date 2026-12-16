// Standalone Metro entry, not imported by the wallet.
import {URLSearchParams} from 'whatwg-url-without-unicode';
import {mergeHistoryEvents} from 'hive-keychain-commons/lib/evm/history-events.utils';
import {createSwapShortcutUtils} from 'hive-keychain-commons/lib/portfolio/swap-shortcut.utils';

const {buildSwapIncomingTokenParams, readSwapIncomingToken} =
  createSwapShortcutUtils(URLSearchParams);

const params = buildSwapIncomingTokenParams({
  symbol: 'HIVE',
  ecosystem: 'hive',
});
if (params.get('toSymbol') !== 'HIVE' || params.get('toEcosystem') !== 'hive') {
  throw new Error('Swap shortcut encode mismatch');
}
const token = readSwapIncomingToken(`?${params.toString()}`);
if (!token || token.symbol !== 'HIVE' || token.ecosystem !== 'hive') {
  throw new Error('Swap shortcut decode mismatch');
}

const merged = mergeHistoryEvents(
  [
    {
      timestamp: 2,
      blockNumber: 2,
      transactionIndex: 1,
      transactionHash: '0xAa',
    },
  ],
  [
    {
      timestamp: 2,
      blockNumber: 2,
      transactionIndex: 1,
      transactionHash: '0xaa',
    },
    {
      timestamp: 3,
      blockNumber: 3,
      transactionIndex: 0,
      transactionHash: '0xbb',
    },
  ],
);
if (
  merged.length !== 2 ||
  merged[0].transactionHash !== '0xbb' ||
  merged[1].transactionHash !== '0xAa'
) {
  throw new Error('History merge or sort mismatch');
}

globalThis.print('Portfolio and history vectors passed');
