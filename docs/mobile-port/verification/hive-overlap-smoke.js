// Standalone Metro entry, not imported by the wallet.
import {findAbiJsonBySelector} from 'hive-keychain-commons/lib/evm/abi-selector.utils';
import {
  HIVE_ACCOUNT_QR_PREFIX,
  buildHiveAccountQrPages,
} from 'hive-keychain-commons/lib/hive/hive-account-qr.utils';
import {getRequiredHiveKeyType} from 'hive-keychain-commons/lib/hive/hive-key.utils';
import {
  buildHiveSwapEstimatePath,
  buildHiveSwapSaveBody,
  shouldIncludeHiveSwapHistoryItem,
} from 'hive-keychain-commons/lib/hive/hive-swap.utils';
import {getHiveHoldingsUsd} from 'hive-keychain-commons/lib/hive/hive-valuation.utils';
import {getHiveEngineBalanceBreakdownItems} from 'hive-keychain-commons/lib/portfolio/hive-engine-breakdown.utils';

class FakeInterface {
  constructor(abi) {
    this.abi = abi;
  }
  getFunction(selector) {
    return selector === '0xa9059cbb' ? {name: 'transfer'} : null;
  }
}

if (
  getRequiredHiveKeyType({type: 'vote'}) !== 'posting' ||
  getRequiredHiveKeyType({type: 'addAccountAuthority', method: 'Active'}) !==
    'active' ||
  getRequiredHiveKeyType({type: 'decode', method: 'Memo'}) !== 'memo' ||
  buildHiveSwapEstimatePath('HIVE', 'SWAP.HIVE', '1.5') !==
    'token-swap/estimate/HIVE/SWAP.HIVE/1.5' ||
  buildHiveSwapEstimatePath('HIVE', 'SWAP.HIVE', '0') !== null ||
  !shouldIncludeHiveSwapHistoryItem({status: 'PENDING', transferInitiated: true}) ||
  shouldIncludeHiveSwapHistoryItem({status: 'PENDING', transferInitiated: false})
) {
  throw new Error('Hive key or swap rule mismatch');
}

const saveBody = buildHiveSwapSaveBody({
  steps: [],
  slipperage: 1,
  startToken: 'HIVE',
  endToken: 'HBD',
  amount: 2,
  username: 'alice',
});
if (saveBody.username !== 'alice' || !('partnerFee' in saveBody)) {
  throw new Error('Swap save body mismatch');
}

const pages = buildHiveAccountQrPages(['a', 'b', 'c']);
if (
  HIVE_ACCOUNT_QR_PREFIX !== 'keychain://add_accounts=' ||
  pages.length !== 2 ||
  pages[0].index !== 1 ||
  pages[0].total !== 2 ||
  pages[1].data.join(',') !== 'c'
) {
  throw new Error('Account QR page mismatch');
}

const holdings = getHiveHoldingsUsd({
  hive: 1,
  hbd: 2,
  savingsHive: 0,
  savingsHbd: 0,
  hivePower: 3,
  layerTwoUsd: 4,
  lockedHive: 1,
  lockedHbd: 1,
  hiveUsd: 2,
  hbdUsd: 1,
});
if (holdings !== 2 + 1 + (1 + 3 + 1) * 2 + 4) {
  throw new Error('Holdings mismatch');
}

const items = getHiveEngineBalanceBreakdownItems(
  {
    liquid: 1,
    stake: 2,
    delegationsIn: 0,
    delegationsOut: 0,
    pendingUnstake: 0,
    pendingUndelegations: 0,
  },
  {
    liquid: 'Liquid',
    staked: 'Staked',
    delegatedIn: 'In',
    delegatedOut: 'Out',
    unstaking: 'Unstaking',
    undelegating: 'Undelegating',
  },
);
if (items.map((item) => item.key).join(',') !== 'liquid,stake') {
  throw new Error('Breakdown mismatch');
}

const abi = findAbiJsonBySelector(
  '0xa9059cbb0000',
  [{abi: [{name: 'transfer'}]}],
  FakeInterface,
);
if (!abi || !abi.includes('transfer')) {
  throw new Error('ABI selector mismatch');
}

globalThis.print('Hive overlap vectors passed');
