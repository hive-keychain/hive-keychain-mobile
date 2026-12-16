import {Account} from 'actions/interfaces';
import {formatEvmAddress} from 'hive-keychain-commons/lib/evm/address-display.utils';
import {EvmAccountRecord} from 'reducers/evmAccounts';

export type MultichainAccountFilter = 'all' | 'hive' | 'evm';

export type MultichainSelectorKind = 'hive' | 'evm';

export type MultichainSelectorRef =
  | {kind: 'hive'; name: string}
  | {kind: 'evm'; address: string};

export const MULTICHAIN_HIVE_PREFIX = 'hive:';
export const MULTICHAIN_EVM_PREFIX = 'evm:';

export const encodeMultichainSelectorValue = (
  ref: MultichainSelectorRef,
): string =>
  ref.kind === 'hive'
    ? `${MULTICHAIN_HIVE_PREFIX}${ref.name}`
    : `${MULTICHAIN_EVM_PREFIX}${ref.address}`;

export const parseMultichainSelectorValue = (
  value: string,
): MultichainSelectorRef | null => {
  if (value.startsWith(MULTICHAIN_HIVE_PREFIX)) {
    const name = value.slice(MULTICHAIN_HIVE_PREFIX.length).trim();
    return name ? {kind: 'hive', name} : null;
  }
  if (value.startsWith(MULTICHAIN_EVM_PREFIX)) {
    const address = value.slice(MULTICHAIN_EVM_PREFIX.length).trim();
    return address ? {kind: 'evm', address} : null;
  }
  return null;
};

export type MultichainSelectorListItem = {
  value: string;
  label: string;
  copyValue: string;
  kind: MultichainSelectorKind;
  searchText: string;
};

export const buildHiveSelectorItem = (
  account: Account,
): MultichainSelectorListItem => {
  const name = account.name ?? '';
  return {
    value: encodeMultichainSelectorValue({kind: 'hive', name}),
    label: `@${name}`,
    copyValue: name,
    kind: 'hive',
    searchText: `${name} hive @${name}`.toLowerCase(),
  };
};

export const buildEvmSelectorItem = (
  account: EvmAccountRecord,
): MultichainSelectorListItem => {
  const shortened = formatEvmAddress(account.address);
  const nickname = account.nickname?.trim();
  const label = nickname ? `${nickname} · ${shortened}` : shortened;
  return {
    value: encodeMultichainSelectorValue({
      kind: 'evm',
      address: account.address,
    }),
    label,
    copyValue: account.address,
    kind: 'evm',
    searchText: `${nickname ?? ''} ${account.address} ${shortened} evm`.toLowerCase(),
  };
};

export const buildMultichainSelectorItems = (
  hiveAccounts: Account[],
  evmAccounts: EvmAccountRecord[],
  filter: MultichainAccountFilter = 'all',
  options?: {includeHidden?: boolean},
): MultichainSelectorListItem[] => {
  const visibleEvm = options?.includeHidden
    ? evmAccounts
    : evmAccounts.filter((account) => !account.hide);
  const hiveItems =
    filter === 'evm' ? [] : hiveAccounts.map(buildHiveSelectorItem);
  const evmItems =
    filter === 'hive' ? [] : visibleEvm.map(buildEvmSelectorItem);
  return [...hiveItems, ...evmItems];
};

export const filterMultichainSelectorItems = (
  items: MultichainSelectorListItem[],
  searchValue: string,
): MultichainSelectorListItem[] => {
  const needle = searchValue.trim().toLowerCase();
  if (!needle) {
    return items;
  }
  return items.filter(
    (item) =>
      item.searchText.includes(needle) ||
      item.label.toLowerCase().includes(needle) ||
      item.copyValue.toLowerCase().includes(needle),
  );
};

export const resolveSelectedMultichainItem = (
  items: MultichainSelectorListItem[],
  activeHiveName: string | undefined,
  activeEvmAddress: string | null | undefined,
  preferEvm: boolean,
): MultichainSelectorListItem | null => {
  if (preferEvm && activeEvmAddress) {
    const match = items.find(
      (item) =>
        item.kind === 'evm' &&
        item.copyValue.toLowerCase() === activeEvmAddress.toLowerCase(),
    );
    if (match) return match;
  }
  if (activeHiveName) {
    const match = items.find(
      (item) => item.kind === 'hive' && item.copyValue === activeHiveName,
    );
    if (match) return match;
  }
  if (activeEvmAddress) {
    const match = items.find(
      (item) =>
        item.kind === 'evm' &&
        item.copyValue.toLowerCase() === activeEvmAddress.toLowerCase(),
    );
    if (match) return match;
  }
  return items[0] ?? null;
};
