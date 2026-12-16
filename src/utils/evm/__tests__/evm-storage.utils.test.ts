/**
 * @jest-environment node
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {Wallet, ethers} from 'ethers';
import {
  addNextDerivedEvmAddress,
  createEvmWalletOffline,
  generateEvmRecoveryPhrase,
  discoverAndPersistEvmSeedAddresses,
  expandStoredEvmSources,
  hasEncryptedEvmAccounts,
  importEvmPrivateKeyOffline,
  removeEvmAccount,
  restoreEvmSeedOffline,
} from '../evm-storage.utils';
import {EvmAccountSource} from '../evm-wallet.types';

describe('evm-storage.utils', () => {
  const mk = 'test-master-key';
  const vectorPhrase = `${'abandon '.repeat(11)}about`;
  const vectorAddress = '0x9858EfFD232B4033E47d90003D41EC34EcaEda94';

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('reports no encrypted EVM accounts by default', async () => {
    expect(await hasEncryptedEvmAccounts()).toBe(false);
  });

  it('restores the BIP-39 zero-entropy 12-word first address offline', async () => {
    const result = await restoreEvmSeedOffline(mk, vectorPhrase);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.accounts).toHaveLength(1);
    expect(result.accounts[0].address).toBe(vectorAddress);
    expect(result.accounts[0].path).toBe("44'/60'/0'/0/0");
    expect(result.accounts[0].source).toBe(EvmAccountSource.SEED);
    expect(await hasEncryptedEvmAccounts()).toBe(true);
    expect(
      await AsyncStorage.getItem(KeychainStorageKeyEnum.EVM_ACCOUNTS),
    ).toBeTruthy();
  });

  it('rejects a duplicate restored address', async () => {
    await restoreEvmSeedOffline(mk, vectorPhrase);
    const second = await restoreEvmSeedOffline(mk, vectorPhrase);
    expect(second).toEqual({ok: false, code: 'duplicate_address'});
  });

  it('rejects an invalid mnemonic without storing anything', async () => {
    const result = await restoreEvmSeedOffline(mk, 'not a real phrase');
    expect(result.ok).toBe(false);
    expect(await hasEncryptedEvmAccounts()).toBe(false);
  });

  it('generates a recovery phrase without writing storage', async () => {
    const phrase = generateEvmRecoveryPhrase(12);
    expect(phrase.split(' ')).toHaveLength(12);
    expect(await hasEncryptedEvmAccounts()).toBe(false);
  });

  it('creates a wallet offline and returns the phrase once', async () => {
    const result = await createEvmWalletOffline(mk, 12);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.phrase?.split(' ')).toHaveLength(12);
    expect(result.accounts[0].address).toMatch(/^0x[a-fA-F0-9]{40}$/);
    expect(result.accounts[0].source).toBe(EvmAccountSource.SEED);
  });

  it('imports a private key offline', async () => {
    const wallet = Wallet.createRandom();
    const result = await importEvmPrivateKeyOffline(mk, wallet.privateKey);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.accounts[0].address).toBe(wallet.address);
    expect(result.accounts[0].source).toBe(EvmAccountSource.IMPORTED);
  });

  it('rejects a duplicate imported private key address', async () => {
    const wallet = Wallet.createRandom();
    await importEvmPrivateKeyOffline(mk, wallet.privateKey);
    const second = await importEvmPrivateKeyOffline(mk, wallet.privateKey);
    expect(second).toEqual({ok: false, code: 'duplicate_address'});
  });

  it('expands stored seed sources to public accounts', () => {
    const accounts = expandStoredEvmSources([
      {
        type: EvmAccountSource.SEED,
        seed: vectorPhrase,
        id: 1,
        accounts: [{id: 0, path: "44'/60'/0'/0/0", order: 1}],
      },
    ]);
    expect(accounts[0].address).toBe(vectorAddress);
  });

  it('adds the next derived seed address without RPC', async () => {
    const restored = await restoreEvmSeedOffline(mk, vectorPhrase);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;

    const result = await addNextDerivedEvmAddress(mk, restored.accounts[0].seedId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.accounts).toHaveLength(2);
    expect(result.accounts[1].path).toBe("44'/60'/0'/0/1");
    expect(result.accounts[1].address).toMatch(/^0x[a-fA-F0-9]{40}$/);
  });

  it('persists selected discovery addresses for a seed source', async () => {
    const restored = await restoreEvmSeedOffline(mk, vectorPhrase);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;

    const seedId = restored.accounts[0].seedId;
    const result = await discoverAndPersistEvmSeedAddresses(
      mk,
      seedId,
      async (address) => {
        if (address.toLowerCase() === vectorAddress.toLowerCase()) {
          return ethers.parseEther('0.1');
        }
        return 0n;
      },
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.accounts).toHaveLength(1);
    expect(result.accounts[0].address).toBe(vectorAddress);
  });

  it('returns rpc_unavailable when balance reads fail', async () => {
    const restored = await restoreEvmSeedOffline(mk, vectorPhrase);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;

    const result = await discoverAndPersistEvmSeedAddresses(
      mk,
      restored.accounts[0].seedId,
      async () => {
        throw new Error('offline');
      },
    );
    expect(result).toEqual({ok: false, code: 'rpc_unavailable'});
  });

  it('removes an EVM account and drops an empty source', async () => {
    const restored = await restoreEvmSeedOffline(mk, vectorPhrase);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;

    const result = await removeEvmAccount(
      mk,
      restored.accounts[0].seedId,
      restored.accounts[0].id,
    );
    expect(result).toEqual({ok: true, accounts: []});
    expect(await hasEncryptedEvmAccounts()).toBe(false);
  });
});
