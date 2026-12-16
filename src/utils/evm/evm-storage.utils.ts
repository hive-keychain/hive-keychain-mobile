import AsyncStorage from '@react-native-async-storage/async-storage';
import {HDNodeWallet, ethers} from 'ethers';
import {
  createImportAddressFilter,
} from 'hive-keychain-commons/lib/evm/import-address.utils';
import {getEvmAccountDerivationPath} from 'hive-keychain-commons/lib/evm/derivation-path.utils';
import {EvmAccountSource} from 'hive-keychain-commons/lib/evm/public-account.interface';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {EncryptedStorageUtils} from 'utils/storage/encryptedStorage.utils';
import {
  discoverEvmSeedAddresses,
  getSelectedDiscoveredAddresses,
} from './evm-discovery.utils';
import {evmSoftwareAccounts} from './evm-software-account.utils';
import {
  EvmPublicAccount,
  StoredEvmAccountSource,
  StoredEvmImportedSource,
  StoredEvmSeedSource,
} from './evm-wallet.types';

const IMPORTED_SOURCE_NICKNAME = 'Imported';

type EvmAccountsBlob = {list: StoredEvmAccountSource[]};

const isSeedSource = (
  source: StoredEvmAccountSource,
): source is StoredEvmSeedSource =>
  source?.type === EvmAccountSource.SEED && typeof source.seed === 'string';

const isImportedSource = (
  source: StoredEvmAccountSource,
): source is StoredEvmImportedSource =>
  source?.type === EvmAccountSource.IMPORTED;

export const hasEncryptedEvmAccounts = async (): Promise<boolean> => {
  const value = await AsyncStorage.getItem(KeychainStorageKeyEnum.EVM_ACCOUNTS);
  return typeof value === 'string' && value.length > 0;
};

export const loadStoredEvmSources = async (
  mk: string,
): Promise<StoredEvmAccountSource[]> => {
  const blob = (await EncryptedStorageUtils.getFromEncryptedStorage(
    KeychainStorageKeyEnum.EVM_ACCOUNTS,
    mk,
  )) as EvmAccountsBlob | null;
  return Array.isArray(blob?.list) ? blob.list : [];
};

export const saveStoredEvmSources = async (
  mk: string,
  sources: StoredEvmAccountSource[],
): Promise<void> => {
  if (sources.length === 0) {
    await EncryptedStorageUtils.removeFromEncryptedStorage(
      KeychainStorageKeyEnum.EVM_ACCOUNTS,
    );
    return;
  }
  await EncryptedStorageUtils.saveOnEncryptedStorage(
    KeychainStorageKeyEnum.EVM_ACCOUNTS,
    {list: sources} satisfies EvmAccountsBlob,
    mk,
  );
};

const expandSeedSource = (source: StoredEvmSeedSource): EvmPublicAccount[] =>
  source.accounts.map((account) => {
    const wallet = HDNodeWallet.fromPhrase(
      source.seed,
      undefined,
      account.path,
    );
    return {
      address: wallet.address,
      seedId: source.id,
      id: account.id,
      path: account.path,
      nickname: account.nickname,
      seedNickname: source.nickname,
      order: account.order,
      hide: account.hide,
      source: EvmAccountSource.SEED,
    };
  });

const expandImportedSource = (
  source: StoredEvmImportedSource,
): EvmPublicAccount[] =>
  source.accounts.map((account) => ({
    address: account.address,
    seedId: source.id,
    id: account.id,
    path: account.path,
    nickname: account.nickname,
    seedNickname: source.nickname,
    order: account.order,
    hide: account.hide,
    source: EvmAccountSource.IMPORTED,
  }));

export const expandStoredEvmSources = (
  sources: StoredEvmAccountSource[],
): EvmPublicAccount[] => {
  const accounts: EvmPublicAccount[] = [];
  for (const source of sources) {
    if (isSeedSource(source)) {
      accounts.push(...expandSeedSource(source));
    } else if (isImportedSource(source)) {
      accounts.push(...expandImportedSource(source));
    }
  }
  return accounts.sort((a, b) => a.seedId - b.seedId || a.id - b.id);
};

export const loadEvmPublicAccounts = async (
  mk: string,
): Promise<EvmPublicAccount[]> =>
  expandStoredEvmSources(await loadStoredEvmSources(mk));

const nextSourceId = (sources: StoredEvmAccountSource[]): number =>
  sources.reduce((max, source) => Math.max(max, source.id), 0) + 1;

const collectStoredAddresses = (
  sources: StoredEvmAccountSource[],
): string[] => {
  const addresses: string[] = [];
  for (const source of sources) {
    if (isSeedSource(source)) {
      for (const account of source.accounts) {
        addresses.push(
          HDNodeWallet.fromPhrase(source.seed, undefined, account.path).address,
        );
      }
    } else if (isImportedSource(source)) {
      for (const account of source.accounts) {
        addresses.push(account.address);
      }
    }
  }
  return addresses;
};

export type EvmSeedPersistResult =
  | {ok: true; accounts: EvmPublicAccount[]; phrase?: string}
  | {
      ok: false;
      code:
        | 'invalid_mnemonic_length'
        | 'invalid_mnemonic_word'
        | 'invalid_mnemonic_checksum'
        | 'unknown_mnemonic_error'
        | 'invalid_private_key'
        | 'duplicate_address';
      wordNumber?: number;
    };

/** @deprecated Use EvmSeedPersistResult */
export type RestoreEvmSeedResult = EvmSeedPersistResult;

const persistSeedWallet = async (
  mk: string,
  seedPhrase: string,
  firstAddress: string,
  nickname?: string,
): Promise<EvmSeedPersistResult> => {
  const previous = await loadStoredEvmSources(mk);
  const acceptAddress = createImportAddressFilter(
    collectStoredAddresses(previous),
  );
  if (!acceptAddress(firstAddress)) {
    return {ok: false, code: 'duplicate_address'};
  }

  const path = getEvmAccountDerivationPath(0);
  const source: StoredEvmSeedSource = {
    type: EvmAccountSource.SEED,
    seed: seedPhrase,
    id: nextSourceId(previous),
    nickname,
    accounts: [
      {
        id: 0,
        path,
        order: 1,
        nickname: '',
      },
    ],
  };

  const nextSources = [...previous, source];
  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};

/**
 * Offline seed restore: validate the phrase, save the first derived address,
 * and leave balance/discovery for a later connected step.
 */
export const restoreEvmSeedOffline = async (
  mk: string,
  phrase: string,
  nickname?: string,
): Promise<EvmSeedPersistResult> => {
  const restored = evmSoftwareAccounts.restoreSeed(phrase.trim());
  if (restored.error || !restored.wallet) {
    return {
      ok: false,
      code: restored.error?.code ?? 'unknown_mnemonic_error',
      wordNumber:
        restored.error && 'wordNumber' in restored.error
          ? restored.error.wordNumber
          : undefined,
    };
  }

  const first = restored.wallet.deriveChild(0);
  return persistSeedWallet(mk, first.mnemonic!.phrase, first.address, nickname);
};

/**
 * Import a seed export that may include multiple labeled derivation paths.
 * Skips when the first derived address already exists.
 */
export const importEvmSeedExportOffline = async (
  mk: string,
  phrase: string,
  accounts: Array<{id: number; path: string; nickname?: string}>,
  nickname?: string,
): Promise<EvmSeedPersistResult> => {
  const restored = evmSoftwareAccounts.restoreSeed(phrase.trim());
  if (restored.error || !restored.wallet) {
    return {
      ok: false,
      code: restored.error?.code ?? 'unknown_mnemonic_error',
      wordNumber:
        restored.error && 'wordNumber' in restored.error
          ? restored.error.wordNumber
          : undefined,
    };
  }

  const previous = await loadStoredEvmSources(mk);
  const acceptAddress = createImportAddressFilter(
    collectStoredAddresses(previous),
  );
  const root = restored.wallet;
  const firstAddress = root.deriveChild(0).address;
  if (!acceptAddress(firstAddress)) {
    return {ok: false, code: 'duplicate_address'};
  }

  const selected =
    accounts.length > 0
      ? accounts
      : [
          {
            id: 0,
            path: getEvmAccountDerivationPath(0),
            nickname: '',
          },
        ];

  const source: StoredEvmSeedSource = {
    type: EvmAccountSource.SEED,
    seed: root.mnemonic!.phrase,
    id: nextSourceId(previous),
    nickname,
    accounts: selected.map((account, index) => ({
      id: account.id,
      path: account.path || getEvmAccountDerivationPath(account.id),
      order: index + 1,
      nickname: account.nickname ?? '',
    })),
  };

  const nextSources = [...previous, source];
  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};

/**
 * Generate a new recovery phrase without writing storage. Persist only after
 * the user verifies the backup (same order as the extension create flow).
 */
export const generateEvmRecoveryPhrase = (
  wordCount: 12 | 24 = 12,
): string => {
  const wallet = evmSoftwareAccounts.createWallet(
    wordCount,
    (length) => ethers.randomBytes(length),
  );
  return wallet.mnemonic!.phrase;
};

/**
 * Create a new 12- or 24-word wallet offline and save the first address.
 * Prefer generate + restore for the UI create/verify path; this helper remains
 * for direct offline create in tests.
 */
export const createEvmWalletOffline = async (
  mk: string,
  wordCount: 12 | 24 = 12,
  nickname?: string,
): Promise<EvmSeedPersistResult> => {
  const phrase = generateEvmRecoveryPhrase(wordCount);
  const result = await restoreEvmSeedOffline(mk, phrase, nickname);
  if (!result.ok) {
    return result;
  }
  return {...result, phrase};
};

/**
 * Import a private key offline. Matches extension: append to the imported
 * source when one exists; reject duplicates.
 */
export const importEvmPrivateKeyOffline = async (
  mk: string,
  privateKey: string,
  nickname?: string,
): Promise<EvmSeedPersistResult> => {
  const imported = evmSoftwareAccounts.importPrivateKey(privateKey);
  if (imported.error || !imported.wallet) {
    return {ok: false, code: 'invalid_private_key'};
  }

  const previous = await loadStoredEvmSources(mk);
  const acceptAddress = createImportAddressFilter(
    collectStoredAddresses(previous),
  );
  if (!acceptAddress(imported.wallet.address)) {
    return {ok: false, code: 'duplicate_address'};
  }

  const existingImported = previous.find(isImportedSource);
  const nextId =
    (existingImported?.accounts.reduce(
      (max, account) => Math.max(max, account.id),
      -1,
    ) ?? -1) + 1;
  const nextOrder =
    previous.reduce(
      (max, source) =>
        Math.max(
          max,
          ...source.accounts.map((account) => account.order ?? 0),
        ),
      0,
    ) + 1;

  const newAccount = {
    id: nextId,
    address: imported.wallet.address,
    privateKey: imported.wallet.privateKey,
    path: '',
    order: nextOrder,
    nickname: nickname ?? '',
  };

  let nextSources: StoredEvmAccountSource[];
  if (existingImported) {
    nextSources = previous.map((source) =>
      source === existingImported
        ? {...source, accounts: [...source.accounts, newAccount]}
        : source,
    );
  } else {
    const importedSource: StoredEvmImportedSource = {
      type: EvmAccountSource.IMPORTED,
      nickname: IMPORTED_SOURCE_NICKNAME,
      id: nextSourceId(previous),
      accounts: [newAccount],
    };
    nextSources = [...previous, importedSource];
  }

  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};

export type MutateEvmAccountsResult =
  | {ok: true; accounts: EvmPublicAccount[]}
  | {
      ok: false;
      code:
        | 'not_found'
        | 'not_seed_source'
        | 'duplicate_address'
        | 'rpc_unavailable';
    };

/**
 * Manually add the next derived address for a seed source (no RPC discovery).
 * Matches the extension add-next path for addresses a balance scan can miss.
 */
export const addNextDerivedEvmAddress = async (
  mk: string,
  seedId: number,
  nickname?: string,
): Promise<MutateEvmAccountsResult> => {
  const previous = await loadStoredEvmSources(mk);
  const sourceIndex = previous.findIndex(
    (source) => source.id === seedId && isSeedSource(source),
  );
  if (sourceIndex < 0) {
    return {ok: false, code: 'not_found'};
  }

  const source = previous[sourceIndex] as StoredEvmSeedSource;
  const nextIndex =
    source.accounts.reduce((max, account) => Math.max(max, account.id), -1) +
    1;
  const path = getEvmAccountDerivationPath(nextIndex);
  const address = HDNodeWallet.fromPhrase(source.seed, undefined, path).address;
  const acceptAddress = createImportAddressFilter(
    collectStoredAddresses(previous),
  );
  if (!acceptAddress(address)) {
    return {ok: false, code: 'duplicate_address'};
  }

  const nextOrder =
    previous.reduce(
      (max, item) =>
        Math.max(max, ...item.accounts.map((account) => account.order ?? 0)),
      0,
    ) + 1;

  const nextSource: StoredEvmSeedSource = {
    ...source,
    accounts: [
      ...source.accounts,
      {
        id: nextIndex,
        path,
        order: nextOrder,
        nickname: nickname ?? '',
      },
    ],
  };
  const nextSources = previous.map((item, index) =>
    index === sourceIndex ? nextSource : item,
  );
  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};

/**
 * Run balance discovery for a seed source and replace its stored addresses
 * with the selected discovery set (first address + funded ones).
 */
export const discoverAndPersistEvmSeedAddresses = async (
  mk: string,
  seedId: number,
  getBalanceWei: (address: string) => Promise<bigint>,
): Promise<MutateEvmAccountsResult> => {
  const previous = await loadStoredEvmSources(mk);
  const sourceIndex = previous.findIndex(
    (source) => source.id === seedId && isSeedSource(source),
  );
  if (sourceIndex < 0) {
    return {ok: false, code: 'not_found'};
  }

  const source = previous[sourceIndex] as StoredEvmSeedSource;

  let discovered;
  try {
    discovered = await discoverEvmSeedAddresses((index) => {
      const path = getEvmAccountDerivationPath(index);
      return {
        path,
        address: HDNodeWallet.fromPhrase(source.seed, undefined, path).address,
      };
    }, getBalanceWei);
  } catch {
    return {ok: false, code: 'rpc_unavailable'};
  }

  const selected = getSelectedDiscoveredAddresses(discovered);
  const nicknameById = new Map(
    source.accounts.map((account) => [account.id, account.nickname ?? '']),
  );

  const nextSource: StoredEvmSeedSource = {
    ...source,
    accounts: selected.map((entry, orderIndex) => ({
      id: entry.index,
      path: entry.path,
      order: orderIndex + 1,
      nickname: nicknameById.get(entry.index) ?? '',
    })),
  };

  const nextSources = previous.map((item, index) =>
    index === sourceIndex ? nextSource : item,
  );
  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};

/**
 * Remove one public EVM account. Drops empty sources. Caller decides whether
 * an empty wallet should wipe Hive too.
 */
export const removeEvmAccount = async (
  mk: string,
  seedId: number,
  accountId: number,
): Promise<MutateEvmAccountsResult> => {
  const previous = await loadStoredEvmSources(mk);
  const sourceIndex = previous.findIndex((source) => source.id === seedId);
  if (sourceIndex < 0) {
    return {ok: false, code: 'not_found'};
  }

  const source = previous[sourceIndex];
  const remainingAccounts = source.accounts.filter(
    (account) => account.id !== accountId,
  );
  if (remainingAccounts.length === source.accounts.length) {
    return {ok: false, code: 'not_found'};
  }

  let nextSources: StoredEvmAccountSource[];
  if (remainingAccounts.length === 0) {
    nextSources = previous.filter((_, index) => index !== sourceIndex);
  } else {
    nextSources = previous.map((item, index) =>
      index === sourceIndex
        ? ({...item, accounts: remainingAccounts} as StoredEvmAccountSource)
        : item,
    );
  }

  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};

const updateStoredAccountFields = async (
  mk: string,
  seedId: number,
  accountId: number,
  patch: {nickname?: string; hide?: boolean; order?: number},
): Promise<MutateEvmAccountsResult> => {
  const previous = await loadStoredEvmSources(mk);
  const sourceIndex = previous.findIndex((source) => source.id === seedId);
  if (sourceIndex < 0) {
    return {ok: false, code: 'not_found'};
  }

  const source = previous[sourceIndex];
  const accountIndex = source.accounts.findIndex(
    (account) => account.id === accountId,
  );
  if (accountIndex < 0) {
    return {ok: false, code: 'not_found'};
  }

  const nextAccounts = source.accounts.map((account, index) =>
    index === accountIndex ? {...account, ...patch} : account,
  );
  const nextSources = previous.map((item, index) =>
    index === sourceIndex
      ? ({...item, accounts: nextAccounts} as StoredEvmAccountSource)
      : item,
  );
  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};

export const updateEvmAccountNickname = (
  mk: string,
  seedId: number,
  accountId: number,
  nickname: string,
): Promise<MutateEvmAccountsResult> =>
  updateStoredAccountFields(mk, seedId, accountId, {
    nickname: nickname.trim(),
  });

export const setEvmAccountHidden = (
  mk: string,
  seedId: number,
  accountId: number,
  hide: boolean,
): Promise<MutateEvmAccountsResult> =>
  updateStoredAccountFields(mk, seedId, accountId, {hide});

/**
 * Persist selector order among visible EVM accounts. Hidden accounts keep
 * their previous order values.
 */
export const reorderEvmAccounts = async (
  mk: string,
  ordered: Array<{seedId: number; id: number}>,
): Promise<MutateEvmAccountsResult> => {
  const previous = await loadStoredEvmSources(mk);
  const orderByKey = new Map(
    ordered.map((ref, index) => [`${ref.seedId}:${ref.id}`, index + 1]),
  );

  const nextSources = previous.map((source) => ({
    ...source,
    accounts: source.accounts.map((account) => {
      const nextOrder = orderByKey.get(`${source.id}:${account.id}`);
      return nextOrder === undefined ? account : {...account, order: nextOrder};
    }),
  })) as StoredEvmAccountSource[];

  await saveStoredEvmSources(mk, nextSources);
  return {ok: true, accounts: expandStoredEvmSources(nextSources)};
};
