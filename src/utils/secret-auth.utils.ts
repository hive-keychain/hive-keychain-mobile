import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import AuthUtils from 'utils/authentication.utils';
import {translate} from 'utils/localize';

export type FreshAuthResult =
  | 'authenticated'
  | 'cancelled'
  | 'failed'
  | 'pin_required';

/**
 * Require a fresh biometric or PIN check before revealing/copying secrets.
 * Call with a PIN when the UI collected one after `pin_required`.
 * Cancel leaves secrets hidden and must not touch the clipboard.
 */
export const requestFreshAuth = async (options?: {
  promptKey?: string;
  pin?: string;
}): Promise<FreshAuthResult> => {
  const promptKey = options?.promptKey ?? 'unlock.authenticate';
  const pin = options?.pin?.trim();

  if (pin) {
    try {
      const valid = await AuthUtils.verifyPin(pin);
      return valid ? 'authenticated' : 'failed';
    } catch {
      return 'failed';
    }
  }

  const biometricsEnabled =
    (await AsyncStorage.getItem(
      KeychainStorageKeyEnum.IS_BIOMETRICS_LOGIN_ENABLED,
    )) === 'true';

  if (biometricsEnabled) {
    try {
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (enrolled) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: translate(promptKey),
          disableDeviceFallback: true,
          cancelLabel: translate('common.cancel'),
        });
        if (result.success) {
          return 'authenticated';
        }
        // User dismissed or failed biometrics — do not fall through to PIN
        // automatically; the caller shows PIN only when they choose to.
        if (
          result.error === 'user_cancel' ||
          result.error === 'system_cancel' ||
          result.error === 'app_cancel'
        ) {
          return 'cancelled';
        }
        return 'failed';
      }
    } catch {
      // Fall through to PIN when biometric APIs are unavailable.
    }
  }

  return 'pin_required';
};

export const SecretAuthUtils = {
  requestFreshAuth,
};

export default SecretAuthUtils;
