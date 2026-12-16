import {
  EVM_ACCOUNT_QR_PREFIX,
  EvmQrImportedExport,
  EvmQrPayload,
  EvmQrSeedExport,
  buildEvmAccountQrPages,
  decodeEvmAccountQrPayload,
  encodeEvmAccountQrPages,
  encodeEvmAccountQrPayload,
} from 'hive-keychain-commons/lib/evm/evm-account-qr.utils';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';
import {loadStoredEvmSources} from './evm-storage.utils';

export {
  EVM_ACCOUNT_QR_PREFIX,
  buildEvmAccountQrPages,
  decodeEvmAccountQrPayload,
  encodeEvmAccountQrPages,
  encodeEvmAccountQrPayload,
};
export type {EvmQrImportedExport, EvmQrPayload, EvmQrSeedExport};

/** @deprecated Prefer EVM_ACCOUNT_QR_PREFIX from Commons. */
export const EVM_QR_CONTENT_PREFIX = EVM_ACCOUNT_QR_PREFIX;

/**
 * Build an export payload from encrypted sources for the selected public
 * addresses. Seed exports include the phrase once per seedId.
 */
export const buildEvmAccountQrPayload = async (
  mk: string,
  selected: Array<{
    address: string;
    seedId: number;
    id: number;
    source: EvmAccountSource.SEED | EvmAccountSource.IMPORTED;
  }>,
): Promise<EvmQrPayload> => {
  const sources = await loadStoredEvmSources(mk);
  const bySeed = new Map<number, EvmQrSeedExport>();
  const imported: EvmQrImportedExport[] = [];

  for (const item of selected) {
    if (item.source === EvmAccountSource.SEED) {
      const source = sources.find(
        (entry) =>
          entry.type === EvmAccountSource.SEED && entry.id === item.seedId,
      );
      if (!source || source.type !== EvmAccountSource.SEED) continue;
      const account = source.accounts.find((entry) => entry.id === item.id);
      if (!account) continue;
      const existing = bySeed.get(source.id) ?? {
        kind: 'seed' as const,
        phrase: source.seed,
        nickname: source.nickname,
        accounts: [],
      };
      existing.accounts.push({
        id: account.id,
        path: account.path,
        nickname: account.nickname,
      });
      bySeed.set(source.id, existing);
      continue;
    }

    const source = sources.find(
      (entry) =>
        entry.type === EvmAccountSource.IMPORTED && entry.id === item.seedId,
    );
    if (!source || source.type !== EvmAccountSource.IMPORTED) continue;
    const account = source.accounts.find((entry) => entry.id === item.id);
    if (!account?.privateKey) continue;
    imported.push({
      kind: 'imported',
      privateKey: account.privateKey,
      address: account.address,
      nickname: account.nickname,
    });
  }

  return {
    version: 1,
    type: 'keychain_evm_accounts',
    accounts: [...bySeed.values(), ...imported],
  };
};

/** Build independently importable QR page URLs for the selected accounts. */
export const buildEvmAccountQrUrls = async (
  mk: string,
  selected: Array<{
    address: string;
    seedId: number;
    id: number;
    source: EvmAccountSource.SEED | EvmAccountSource.IMPORTED;
  }>,
): Promise<string[]> => {
  const payload = await buildEvmAccountQrPayload(mk, selected);
  return encodeEvmAccountQrPages(payload.accounts);
};
