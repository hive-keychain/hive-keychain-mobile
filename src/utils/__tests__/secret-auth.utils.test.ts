import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import {KeychainStorageKeyEnum} from 'src/enums/keychainStorageKey.enum';
import AuthUtils from 'utils/authentication.utils';
import {requestFreshAuth} from 'utils/secret-auth.utils';

jest.mock('utils/authentication.utils', () => ({
  __esModule: true,
  default: {
    verifyPin: jest.fn(),
  },
}));

describe('secret-auth.utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(false);
  });

  it('verifies a supplied PIN without prompting biometrics', async () => {
    (AuthUtils.verifyPin as jest.Mock).mockResolvedValue(true);

    await expect(requestFreshAuth({pin: '1234'})).resolves.toBe(
      'authenticated',
    );
    expect(AuthUtils.verifyPin).toHaveBeenCalledWith('1234');
    expect(LocalAuthentication.authenticateAsync).not.toHaveBeenCalled();
  });

  it('returns failed when the supplied PIN is wrong', async () => {
    (AuthUtils.verifyPin as jest.Mock).mockResolvedValue(false);

    await expect(requestFreshAuth({pin: '0000'})).resolves.toBe('failed');
  });

  it('asks for PIN when biometrics are disabled', async () => {
    await expect(requestFreshAuth()).resolves.toBe('pin_required');
  });

  it('authenticates with biometrics when enabled and enrolled', async () => {
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) =>
      key === KeychainStorageKeyEnum.IS_BIOMETRICS_LOGIN_ENABLED
        ? Promise.resolve('true')
        : Promise.resolve(null),
    );
    (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);
    (LocalAuthentication.authenticateAsync as jest.Mock).mockResolvedValue({
      success: true,
    });

    await expect(requestFreshAuth()).resolves.toBe('authenticated');
    expect(LocalAuthentication.authenticateAsync).toHaveBeenCalled();
  });

  it('returns cancelled when the user dismisses biometrics', async () => {
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) =>
      key === KeychainStorageKeyEnum.IS_BIOMETRICS_LOGIN_ENABLED
        ? Promise.resolve('true')
        : Promise.resolve(null),
    );
    (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);
    (LocalAuthentication.authenticateAsync as jest.Mock).mockResolvedValue({
      success: false,
      error: 'user_cancel',
    });

    await expect(requestFreshAuth()).resolves.toBe('cancelled');
  });
});
