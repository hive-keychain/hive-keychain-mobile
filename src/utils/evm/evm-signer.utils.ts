import {HDNodeWallet, Wallet} from 'ethers';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';
import {loadStoredEvmSources} from './evm-storage.utils';

export type EvmSignerAccountRef = {
  address: string;
  seedId: number;
  id: number;
  path: string;
  source: EvmAccountSource.SEED | EvmAccountSource.IMPORTED;
};

/**
 * Resolve a signing wallet from encrypted storage. Caller must already hold mk.
 */
export const resolveEvmSignerWallet = async (
  mk: string,
  account: EvmSignerAccountRef,
): Promise<HDNodeWallet | Wallet> => {
  const sources = await loadStoredEvmSources(mk);
  if (account.source === EvmAccountSource.SEED) {
    const seed = sources.find(
      (source) =>
        source.type === EvmAccountSource.SEED && source.id === account.seedId,
    );
    if (!seed || seed.type !== EvmAccountSource.SEED) {
      throw new Error('evm_signer_seed_missing');
    }
    const wallet = HDNodeWallet.fromPhrase(seed.seed, undefined, account.path);
    if (wallet.address.toLowerCase() !== account.address.toLowerCase()) {
      throw new Error('evm_signer_address_mismatch');
    }
    return wallet;
  }

  const imported = sources.find(
    (source) =>
      source.type === EvmAccountSource.IMPORTED && source.id === account.seedId,
  );
  if (!imported || imported.type !== EvmAccountSource.IMPORTED) {
    throw new Error('evm_signer_imported_missing');
  }
  const record = imported.accounts.find((item) => item.id === account.id);
  if (!record?.privateKey) {
    throw new Error('evm_signer_key_missing');
  }
  const wallet = new Wallet(record.privateKey);
  if (wallet.address.toLowerCase() !== account.address.toLowerCase()) {
    throw new Error('evm_signer_address_mismatch');
  }
  return wallet;
};
