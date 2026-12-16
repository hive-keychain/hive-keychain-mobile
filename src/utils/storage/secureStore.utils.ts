import * as SecureStore from 'expo-secure-store';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import {translate} from '../localize';

type SecureStoreOptions = {
  requireAuthentication?: boolean;
  authenticationPrompt?: string;
};

/**
 * Android rejects overlapping SecureStore biometric prompts with
 * "Authentication is already in progress". Serialize authenticated ops.
 */
let authenticatedGate: Promise<unknown> = Promise.resolve();

const withAuthenticatedSerialization = async <T>(
  requireAuthentication: boolean,
  operation: () => Promise<T>,
): Promise<T> => {
  if (!requireAuthentication) {
    return operation();
  }

  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = authenticatedGate;
  authenticatedGate = previous.then(
    () => next,
    () => next,
  );
  await previous.catch(() => undefined);
  try {
    return await operation();
  } finally {
    release();
  }
};

const buildOptions = (
  radix: string,
  title?: string,
  options?: SecureStoreOptions,
) => {
  const requireAuthentication =
    options?.requireAuthentication === undefined
      ? true
      : options.requireAuthentication;
  return {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    keychainService: radix,
    requireAuthentication,
    ...(requireAuthentication
      ? {
          authenticationPrompt: translate(
            options?.authenticationPrompt ?? title ?? 'encryption.retrieve',
          ),
        }
      : {}),
  };
};

const saveOnSecureStore = async (
  radix: string,
  string: string,
  title: string,
  options?: SecureStoreOptions,
) => {
  const storeOptions = buildOptions(radix, title, options);
  await withAuthenticatedSerialization(
    storeOptions.requireAuthentication,
    () => SecureStore.setItemAsync(radix, string, storeOptions),
  );
};

const getFromSecureStore = async (
  radix: string,
  options?: SecureStoreOptions,
  title: string = 'encryption.retrieve',
) => {
  const storeOptions = buildOptions(radix, title, options);
  return withAuthenticatedSerialization(
    storeOptions.requireAuthentication,
    () => SecureStore.getItemAsync(radix, storeOptions),
  );
};

const deleteFromSecureStore = async (radix: string) => {
  await SecureStore.deleteItemAsync(radix, {
    keychainService: radix,
  });
};

const clearSecureStore = async () => {
  const knownKeys: string[] = [
    KeychainStorageKeyEnum.SECURE_MK,
    KeychainStorageKeyEnum.MASTER_KEY,
    KeychainStorageKeyEnum.PIN_SALT,
    KeychainStorageKeyEnum.PIN_HASH,
    KeychainStorageKeyEnum.LOCKOUT_DATA,
  ];

  const targets: string[] = [...knownKeys];

  await Promise.all(
    targets.map((key) =>
      SecureStore.deleteItemAsync(key, {keychainService: key}),
    ),
  );
};

const SecureStoreUtils = {
  saveOnSecureStore,
  getFromSecureStore,
  deleteFromSecureStore,
  clearSecureStore,
};

export default SecureStoreUtils;
