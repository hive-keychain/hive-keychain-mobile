import {createStackNavigator} from '@react-navigation/stack';
import MoreInformation, {Info} from 'components/info_buttons/MoreInfo';
import BackNavigationButton from 'components/ui/BackNavigationButton';
import CloseButton from 'components/ui/CloseButton';
import NavigatorTitle from 'components/ui/NavigatorTitle';
import React from 'react';
import {StyleSheet, useWindowDimensions} from 'react-native';
import {EdgeInsets, useSafeAreaInsets} from 'react-native-safe-area-context';
import Accounts from 'screens/hive/drawer/accounts/AccountsMenu';
import ExportQRAccounts from 'screens/hive/drawer/accounts/ExportQRAccounts';
import CreateEvmWallet from 'screens/evm/add/CreateEvmWallet';
import ImportEvmFromKey from 'screens/evm/add/ImportEvmFromKey';
import ImportEvmFromSeed from 'screens/evm/add/ImportEvmFromSeed';
import AddAccountByAuth from 'screens/hive/drawer/accounts/addAccounts/AddAccountByAuth';
import AddAccountByKey from 'screens/hive/drawer/accounts/addAccounts/AddAccountByKey';
import AddAccountChooser from 'screens/hive/drawer/accounts/addAccounts/AddAccountChooser';
import ScanQR from 'screens/hive/drawer/accounts/addAccounts/ScanQR';
import CreateAccountConfirmation from 'screens/hive/drawer/accounts/createAccounts/CreateAccountConfirmation';
import CreateAccountStepOne from 'screens/hive/drawer/accounts/createAccounts/CreateAccountForm';
import AccountManagement from 'screens/hive/drawer/settings/AccountManagement';
import {Theme, useThemeContext} from 'src/context/theme.context';
import {Dimensions} from 'src/interfaces/common.interface';
import {CARD_PADDING_HORIZONTAL} from 'src/styles/card';
import {getColors} from 'src/styles/colors';
import {HEADER_ICON_MARGIN} from 'src/styles/headers';
import {STACK_HEADER_HEIGHT} from 'src/styles/spacing';
import {buildIOSHorizontalStackOptions} from 'utils/navigation.utils';

const Stack = createStackNavigator();

export default () => {
  const {theme} = useThemeContext();
  const styles = getStyles(theme, useWindowDimensions(), useSafeAreaInsets());

  return (
    <Stack.Navigator
      id={undefined}
      screenOptions={buildIOSHorizontalStackOptions(
        getColors(theme).primaryBackground,
        {detachPreviousScreen: false},
      )}>
      <Stack.Screen
        name="AccountsList"
        component={Accounts}
        options={({navigation}) => ({
          headerStyle: styles.header,
          headerTitleAlign: 'center',
          headerTitle: () => <NavigatorTitle title={'common.account'} />,
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          cardStyle: styles.card,
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
        })}
      />
      <Stack.Screen
        name="AddAccountChooserScreen"
        component={AddAccountChooser}
        options={({navigation}) => ({
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          cardStyle: styles.card,
          // Nested navigate from the wallet selector mounts AccountsList under
          // this screen; goBack would land on that menu. Return to home instead.
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerTitle: () => (
            <NavigatorTitle title={'navigation.add_account'} />
          ),
          headerTitleAlign: 'center',
          headerStyle: styles.header,
        })}
      />
      <Stack.Screen
        name="ImportEvmFromSeedScreen"
        component={ImportEvmFromSeed}
        options={({navigation}) => ({
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          cardStyle: styles.card,
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerTitle: () => (
            <NavigatorTitle title={'evm.add.import_seed_title'} />
          ),
          headerTitleAlign: 'center',
          headerStyle: styles.header,
        })}
      />
      <Stack.Screen
        name="ImportEvmFromKeyScreen"
        component={ImportEvmFromKey}
        options={({navigation}) => ({
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          cardStyle: styles.card,
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerTitle: () => (
            <NavigatorTitle title={'evm.add.import_key'} />
          ),
          headerTitleAlign: 'center',
          headerStyle: styles.header,
        })}
      />
      <Stack.Screen
        name="CreateEvmWalletScreen"
        component={CreateEvmWallet}
        options={({navigation}) => ({
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          cardStyle: styles.card,
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerTitle: () => (
            <NavigatorTitle title={'evm.add.create_title'} />
          ),
          headerTitleAlign: 'center',
          headerStyle: styles.header,
        })}
      />
      <Stack.Screen
        name="AddAccountFromWalletScreen"
        component={AddAccountByKey}
        options={({navigation}) => ({
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          cardStyle: styles.card,
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
          headerRight: () => <MoreInformation type={Info.KEYS} />,
          headerTitle: () => (
            <NavigatorTitle title={'navigation.add_account'} />
          ),
          headerTitleAlign: 'center',
          headerStyle: styles.header,
        })}
        initialParams={{wallet: true}}
      />
      <Stack.Screen
        name="ScanQRScreen"
        component={ScanQR}
        options={({navigation}) => ({
          headerTitle: () => (
            <NavigatorTitle title={'navigation.add_account'} />
          ),
          cardStyle: styles.card,
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
          headerRight: () => {
            return <MoreInformation type={Info.QR_ACCOUNT} />;
          },
          headerTitleAlign: 'center',
          headerStyle: styles.header,
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
        })}
        initialParams={{wallet: true}}
      />
      <Stack.Screen
        name="AddAccountFromWalletScreenByAuth"
        component={AddAccountByAuth}
        options={({navigation}) => ({
          cardStyle: styles.card,
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => {
                // @ts-ignore
                navigation.navigate('Wallet');
              }}
            />
          ),
          headerTitle: () => (
            <NavigatorTitle title={'navigation.add_account_by_auth'} />
          ),
          headerTitleAlign: 'center',
          headerStyle: styles.header,
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
        })}
        initialParams={{wallet: true}}
      />
      <Stack.Screen
        name="CreateAccountFromWalletScreenPageOne"
        component={CreateAccountStepOne as any}
        options={({navigation}) => ({
          cardStyle: styles.card,
          headerStyle: styles.header,
          headerTitleAlign: 'center',
          headerTitle: () => (
            <NavigatorTitle title={'navigation.create_account'} />
          ),
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => {
                // @ts-ignore
                navigation.navigate('Wallet');
              }}
            />
          ),
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
        })}
        initialParams={{wallet: true}}
      />
      <Stack.Screen
        name="AccountManagementScreen"
        component={AccountManagement}
        options={({navigation}) => ({
          cardStyle: styles.card,
          headerStyle: styles.header,
          headerTitleAlign: 'center',
          headerTitle: () => <NavigatorTitle title={'navigation.manage'} />,
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          headerRight: () => <MoreInformation type={Info.COPY_KEYS} />,
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
        })}
      />
      <Stack.Screen
        name="ExportAccountsQRScreen"
        component={ExportQRAccounts}
        options={({navigation}) => ({
          headerStyle: styles.header,
          headerTitleAlign: 'center',
          cardStyle: styles.card,
          headerTitle: () => (
            <NavigatorTitle title={'navigation.export_accounts_qr'} />
          ),
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
        })}
      />
      <Stack.Screen
        name="CreateAccountConfirmationScreen"
        component={CreateAccountConfirmation}
        options={({navigation}) => ({
          headerStyle: styles.header,
          headerTitleAlign: 'center',
          cardStyle: styles.card,
          headerTitle: () => (
            <NavigatorTitle title={'navigation.export_accounts_qr'} />
          ),
          headerRightContainerStyle: styles.headerRightContainer,
          headerLeftContainerStyle: styles.headerLeftContainer,
          headerRight: () => (
            <CloseButton
              theme={theme}
              onPress={() => navigation.navigate('Wallet')}
            />
          ),
          headerLeft: () => (
            <BackNavigationButton
              theme={theme}
              onPress={() => navigation.goBack()}
            />
          ),
        })}
      />
    </Stack.Navigator>
  );
};

const getStyles = (
  theme: Theme,
  {width, height}: Dimensions,
  insets: EdgeInsets,
) =>
  StyleSheet.create({
    headerRightContainer: {
      paddingRight: HEADER_ICON_MARGIN,
    },
    headerLeftContainer: {
      paddingLeft: HEADER_ICON_MARGIN,
    },
    header: {
      backgroundColor: getColors(theme).primaryBackground,
      elevation: 0,
      borderWidth: 0,
      shadowColor: 'transparent',
      height: STACK_HEADER_HEIGHT + insets.top,
    },
    card: {
      backgroundColor: getColors(theme).primaryBackground,
    },
    padding: {
      paddingHorizontal: CARD_PADDING_HORIZONTAL,
    },
  });
