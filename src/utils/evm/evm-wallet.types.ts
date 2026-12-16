import {
  EvmAccountSource,
  type EvmAccountMetadata,
} from 'hive-keychain-commons/lib/evm/public-account.interface';

export {EvmAccountSource};

export type StoredEvmSeedAddress = EvmAccountMetadata;

export type StoredEvmSeedSource = {
  type: EvmAccountSource.SEED;
  seed: string;
  id: number;
  nickname?: string;
  accounts: StoredEvmSeedAddress[];
};

export type StoredEvmImportedAccount = EvmAccountMetadata & {
  address: string;
  privateKey: string;
};

export type StoredEvmImportedSource = {
  type: EvmAccountSource.IMPORTED;
  id: number;
  nickname?: string;
  accounts: StoredEvmImportedAccount[];
};

/** Mobile M2 stores software sources only; Ledger is deferred. */
export type StoredEvmAccountSource =
  | StoredEvmSeedSource
  | StoredEvmImportedSource;

export type EvmPublicAccount = {
  address: string;
  seedId: number;
  id: number;
  path: string;
  nickname?: string;
  seedNickname?: string;
  order?: number;
  hide?: boolean;
  source: EvmAccountSource.SEED | EvmAccountSource.IMPORTED;
};
