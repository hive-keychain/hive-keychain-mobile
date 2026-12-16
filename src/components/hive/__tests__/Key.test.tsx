import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {KeyTypes} from 'actions/interfaces';
import React from 'react';
import {Theme} from 'src/context/theme.context';
import {requestFreshAuth} from 'utils/secret-auth.utils';
import Key from '../Key';

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('utils/secret-auth.utils', () => ({
  requestFreshAuth: jest.fn(),
}));

jest.mock('utils/localize', () => ({
  translate: (key: string) => key,
}));

jest.mock('utils/key.utils', () => ({
  KeyUtils: {
    isAuthorizedAccount: jest.fn(() => false),
  },
}));

jest.mock('hive-keychain-commons', () => ({
  FormatUtils: {
    shortenString: (value: string) => value.slice(0, 8),
  },
}));

jest.mock('components/form/EllipticButton', () => {
  const {TouchableOpacity, Text} = require('react-native');
  return ({
    title,
    onPress,
    disabled,
  }: {
    title: string;
    onPress?: () => void;
    disabled?: boolean;
  }) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled}>
      <Text>{title}</Text>
    </TouchableOpacity>
  );
});

jest.mock('components/modals/AddKey', () => () => null);
jest.mock('components/ui/CustomToolTip', () => () => null);
jest.mock('components/ui/Separator', () => () => null);
jest.mock('../Icon', () => {
  const {TouchableOpacity, Text} = require('react-native');
  return ({
    name,
    onPress,
  }: {
    name: string;
    onPress?: () => void;
  }) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}>
      <Text>{name}</Text>
    </TouchableOpacity>
  );
});

jest.mock('react-native-gesture-handler', () => {
  const {TouchableOpacity} = require('react-native');
  return {TouchableOpacity};
});

const Clipboard = require('expo-clipboard');

const privateWif = '5Jprivatekeyvaluefortesting000000000000000000';
const publicKey = 'STMpublickeyvaluefortesting';

const account = {
  name: 'alice',
  keys: {
    posting: privateWif,
    postingPubkey: publicKey,
  },
};

const navigation = {
  addListener: jest.fn(() => jest.fn()),
  navigate: jest.fn(),
};

describe('Key private secret auth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderKey = () =>
    render(
      <Key
        type={KeyTypes.posting}
        account={account as any}
        containerStyle={{}}
        forgetKey={jest.fn()}
        navigation={navigation as any}
        theme={Theme.LIGHT}
      />,
    );

  it('does not copy a private key when fresh auth is cancelled', async () => {
    (requestFreshAuth as jest.Mock).mockResolvedValue('cancelled');
    const {getByTestId} = renderKey();
    fireEvent(getByTestId('copy-private-key'), 'longPress');

    await waitFor(() => {
      expect(requestFreshAuth).toHaveBeenCalled();
    });
    expect(Clipboard.setStringAsync).not.toHaveBeenCalled();
  });

  it('copies a private key only after fresh auth succeeds', async () => {
    (requestFreshAuth as jest.Mock).mockResolvedValue('authenticated');
    const {getByTestId} = renderKey();
    fireEvent(getByTestId('copy-private-key'), 'longPress');

    await waitFor(() => {
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith(privateWif);
    });
  });

  it('still copies a public key without fresh auth', async () => {
    const {getByTestId} = renderKey();
    fireEvent(getByTestId('copy-public-key'), 'longPress');

    await waitFor(() => {
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith(publicKey);
    });
    expect(requestFreshAuth).not.toHaveBeenCalled();
  });
});
