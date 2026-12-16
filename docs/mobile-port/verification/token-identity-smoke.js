// Standalone Metro entry, not imported by the wallet.
import {
  filterVisibleTokens,
  getTotalBalanceInUsd,
  isNativeTokenPlaceholderAddress,
  mergeCustomErc20TokenInfos,
  normalizeCustomNftTokenId,
  sortTokensByUsdValue,
} from 'hive-keychain-commons/lib/evm/token-identity.utils';
import {
  normalizeDiscoveryChainKey,
  readDiscoveryCacheEntry,
} from 'hive-keychain-commons/lib/evm/discovery-cache-key.utils';

if (
  !isNativeTokenPlaceholderAddress(
    '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  ) ||
  normalizeCustomNftTokenId('0xff') !== '255' ||
  normalizeDiscoveryChainKey('0x89') !== '137'
) {
  throw new Error('Token identity mismatch');
}

const visible = filterVisibleTokens(
  [
    {tokenInfo: {type: 'NATIVE'}},
    {
      tokenInfo: {
        type: 'ERC20',
        contractAddress: '0xabc',
        verifiedContract: false,
        possibleSpam: false,
      },
    },
  ],
  {displayNonVerifiedContracts: false, displayPossibleSpam: false},
);
if (visible.length !== 1 || visible[0].tokenInfo.type !== 'NATIVE') {
  throw new Error('Token visibility mismatch');
}

const merged = mergeCustomErc20TokenInfos(
  [{type: 'ERC20', contractAddress: '0xABC'}],
  [{type: 'ERC20', contractAddress: '0xabc'}, {type: 'ERC20', contractAddress: '0xdef'}],
);
if (merged.length !== 2) {
  throw new Error('Custom token merge mismatch');
}

const sorted = sortTokensByUsdValue(
  [
    {balance: BigInt(1), tokenInfo: {type: 'ERC20', priceUsd: 2, decimals: 0}},
    {balance: BigInt(1), tokenInfo: {type: 'NATIVE', priceUsd: 1, decimals: 18}},
  ],
  (value) => value.toString(),
);
if (sorted[0].tokenInfo.type !== 'NATIVE') {
  throw new Error('Token sort mismatch');
}
if (
  getTotalBalanceInUsd(
    [{balance: BigInt(2), tokenInfo: {type: 'ERC20', priceUsd: 3, decimals: 0}}],
    (value) => value.toString(),
  ) !== 6
) {
  throw new Error('USD total mismatch');
}

const entry = readDiscoveryCacheEntry(
  {137: {'0xabc': {updatedAt: 1, response: 'ok'}}},
  '0x89',
  '0xABC',
);
if (entry?.response !== 'ok') {
  throw new Error('Discovery cache key mismatch');
}

globalThis.print('Token identity vectors passed');
