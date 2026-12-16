import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';

export type EvmUiIntent =
  | 'add'
  | 'add_restore'
  | 'add_create'
  | 'add_import'
  | 'manage'
  | 'export';

const INTENT_KEY = KeychainStorageKeyEnum.EVM_UI_INTENT;

type Listener = (intent: EvmUiIntent) => void;
const listeners = new Set<Listener>();

const isEvmUiIntent = (value: string | null): value is EvmUiIntent =>
  value === 'add' ||
  value === 'add_restore' ||
  value === 'add_create' ||
  value === 'add_import' ||
  value === 'manage' ||
  value === 'export';

export const setEvmUiIntent = async (intent: EvmUiIntent): Promise<void> => {
  await AsyncStorage.setItem(INTENT_KEY, intent);
  listeners.forEach((listener) => listener(intent));
};

export const consumeEvmUiIntent = async (): Promise<EvmUiIntent | null> => {
  const value = await AsyncStorage.getItem(INTENT_KEY);
  if (!isEvmUiIntent(value)) {
    return null;
  }
  await AsyncStorage.removeItem(INTENT_KEY);
  return value;
};

/** Live updates when the selector fires an intent while EVM is already open. */
export const subscribeEvmUiIntent = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
