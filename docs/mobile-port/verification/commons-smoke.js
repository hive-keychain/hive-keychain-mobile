// Standalone Metro entry for testing a packed M1 candidate without loading the wallet.
import {
  getOrderRefKey,
  mergeDisplayOrder,
} from 'hive-keychain-commons/lib/evm/account-selector-order.utils';
import {getFiatCurrencyForRegion} from 'hive-keychain-commons/lib/portfolio/fiat-locale.utils';
import {mergePortfolioHistoryPageOne} from 'hive-keychain-commons/lib/portfolio/history-pagination.utils';

const order = mergeDisplayOrder(
  [{type: 'evm', seedId: 7, accountId: 1}],
  ['alice'],
  [{seedId: 7, id: 1}],
);
if (order.map(getOrderRefKey).join() !== 'evm:7-1,hive:alice') {
  throw new Error('Restored selector order changed');
}
const history = mergePortfolioHistoryPageOne(
  [{id: 'same', status: 'pending'}, {id: 'older'}],
  [{id: 'same', status: 'confirmed'}],
  2,
);
if (
  history.length !== 2 ||
  history[0].status !== 'confirmed' ||
  history[1].id !== 'older' ||
  getFiatCurrencyForRegion('JP') !== 'JPY'
) {
  throw new Error('Portfolio history or currency mapping changed');
}
