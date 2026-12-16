import AsyncStorage from '@react-native-async-storage/async-storage';
import {Account} from 'actions/interfaces';
import {
  AccountSelectorOrderRef,
  buildDefaultDisplayOrder,
  evmOrderRef,
  getDisplayOrderIndices,
  getOrderRefKey,
  hiveOrderRef,
  isEvmOrderRef,
  mergeDisplayOrder,
} from 'hive-keychain-commons/lib/evm/account-selector-order.utils';
import {EvmAccountRecord} from 'reducers/evmAccounts';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {
  MultichainSelectorListItem,
  parseMultichainSelectorValue,
} from './account-selector.utils';

export type {AccountSelectorOrderRef};

type StoredDisplayOrder = {list: AccountSelectorOrderRef[]};

const isOrderRef = (value: unknown): value is AccountSelectorOrderRef => {
  if (!value || typeof value !== 'object') return false;
  const ref = value as AccountSelectorOrderRef;
  if (ref.type === 'hive') {
    return typeof ref.name === 'string' && ref.name.length > 0;
  }
  return (
    ref.type === 'evm' &&
    typeof ref.seedId === 'number' &&
    typeof ref.accountId === 'number'
  );
};

export const loadAccountSelectorDisplayOrder = async (): Promise<
  AccountSelectorOrderRef[]
> => {
  try {
    const raw = await AsyncStorage.getItem(
      KeychainStorageKeyEnum.ACCOUNT_SELECTOR_DISPLAY_ORDER,
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredDisplayOrder | AccountSelectorOrderRef[];
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.list)
        ? parsed.list
        : [];
    return list.filter(isOrderRef);
  } catch {
    return [];
  }
};

export const saveAccountSelectorDisplayOrder = async (
  refs: AccountSelectorOrderRef[],
): Promise<void> => {
  const payload: StoredDisplayOrder = {list: refs};
  await AsyncStorage.setItem(
    KeychainStorageKeyEnum.ACCOUNT_SELECTOR_DISPLAY_ORDER,
    JSON.stringify(payload),
  );
};

export const resolveAccountSelectorDisplayOrder = (
  saved: AccountSelectorOrderRef[],
  hiveAccounts: Account[],
  visibleEvmAccounts: EvmAccountRecord[],
): AccountSelectorOrderRef[] => {
  const hiveNames = hiveAccounts.map((account) => account.name);
  if (!saved.length) {
    return buildDefaultDisplayOrder(hiveNames, visibleEvmAccounts);
  }
  return mergeDisplayOrder(saved, hiveNames, visibleEvmAccounts);
};

export const orderRefFromSelectorItem = (
  item: MultichainSelectorListItem,
  evmAccounts: EvmAccountRecord[],
): AccountSelectorOrderRef | null => {
  const parsed = parseMultichainSelectorValue(item.value);
  if (!parsed) return null;
  if (parsed.kind === 'hive') {
    return hiveOrderRef(parsed.name);
  }
  const account = evmAccounts.find(
    (entry) => entry.address.toLowerCase() === parsed.address.toLowerCase(),
  );
  return account ? evmOrderRef(account.seedId, account.id) : null;
};

export const sortSelectorItemsByDisplayOrder = (
  items: MultichainSelectorListItem[],
  order: AccountSelectorOrderRef[],
  evmAccounts: EvmAccountRecord[],
): MultichainSelectorListItem[] => {
  const itemRefs = items
    .map((item) => orderRefFromSelectorItem(item, evmAccounts))
    .filter((ref): ref is AccountSelectorOrderRef => !!ref);
  if (!itemRefs.length) {
    return items;
  }
  const indices = getDisplayOrderIndices(itemRefs, order);
  return indices.map((index) => items[index]).filter(Boolean);
};

export const displayOrderFromDropdownValues = (
  values: string[],
  hiveAccounts: Account[],
  evmAccounts: EvmAccountRecord[],
): AccountSelectorOrderRef[] => {
  const refs: AccountSelectorOrderRef[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const parsed = parseMultichainSelectorValue(value);
    if (!parsed) continue;
    const ref =
      parsed.kind === 'hive'
        ? hiveOrderRef(parsed.name)
        : (() => {
            const account = evmAccounts.find(
              (entry) =>
                entry.address.toLowerCase() === parsed.address.toLowerCase(),
            );
            return account
              ? evmOrderRef(account.seedId, account.id)
              : null;
          })();
    if (!ref) continue;
    const key = getOrderRefKey(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    refs.push(ref);
  }

  // Append any accounts missing from the drag list (e.g. filtered out).
  return resolveAccountSelectorDisplayOrder(refs, hiveAccounts, evmAccounts);
};

export const hiveAccountsFromDisplayOrder = (
  hiveAccounts: Account[],
  order: AccountSelectorOrderRef[],
): Account[] => {
  const byName = new Map(hiveAccounts.map((account) => [account.name, account]));
  const reordered: Account[] = [];
  const seen = new Set<string>();
  for (const ref of order) {
    if (ref.type !== 'hive' || seen.has(ref.name)) continue;
    const account = byName.get(ref.name);
    if (account) {
      reordered.push(account);
      seen.add(ref.name);
    }
  }
  for (const account of hiveAccounts) {
    if (!seen.has(account.name)) {
      reordered.push(account);
    }
  }
  return reordered;
};

export const evmOrderPairsFromDisplayOrder = (
  order: AccountSelectorOrderRef[],
): Array<{seedId: number; id: number}> =>
  order.filter(isEvmOrderRef).map((ref) => ({
    seedId: ref.seedId,
    id: ref.accountId,
  }));
