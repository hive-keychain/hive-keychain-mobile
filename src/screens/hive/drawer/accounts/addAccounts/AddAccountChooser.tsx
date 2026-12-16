import MenuItem from 'components/drawer/drawer-content-item/MenuItem';
import Icon from 'components/hive/Icon';
import {useAppSelector} from 'hooks/redux';
import {AddAccountFromWalletParamList} from 'navigators/mainDrawerStacks/AddAccount.types';
import React, {useEffect, useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';
import {Chain, useChainContext} from 'src/context/multichain.context';
import {Theme, useThemeContext} from 'src/context/theme.context';
import {Icons} from 'src/enums/icons.enum';
import {PRIMARY_RED_COLOR, getColors} from 'src/styles/colors';
import {getMenuCardStyle} from 'src/styles/menu';
import {MARGIN_PADDING} from 'src/styles/spacing';
import {button_link_primary_medium} from 'src/styles/typography';
import {translate} from 'utils/localize';

type AccountType = 'hive' | 'evm';

type Nav = StackNavigationProp<
  AddAccountFromWalletParamList,
  'AddAccountChooserScreen'
>;
type Route = RouteProp<AddAccountFromWalletParamList, 'AddAccountChooserScreen'>;

const resolveInitialType = (
  selectedAccountType: AccountType | undefined,
  chain: Chain,
): AccountType =>
  selectedAccountType === 'evm' || chain === Chain.EVM ? 'evm' : 'hive';

const AddAccountChooser = () => {
  const {theme} = useThemeContext();
  const {chain} = useChainContext();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const hiveAccounts = useAppSelector((state) => state.accounts);
  const hasHiveAccounts = hiveAccounts.length > 0;

  const [selectedType, setSelectedType] = useState<AccountType>(() =>
    resolveInitialType(route.params?.selectedAccountType, chain),
  );

  useEffect(() => {
    setSelectedType(
      resolveInitialType(route.params?.selectedAccountType, chain),
    );
  }, [route.params?.selectedAccountType, chain]);

  const styles = useMemo(() => getStyles(theme), [theme]);

  return (
    <ScrollView
      contentContainerStyle={[getMenuCardStyle(theme), styles.content]}
      keyboardShouldPersistTaps="handled">
      <View style={styles.typeRow}>
        {(['hive', 'evm'] as const).map((type) => {
          const active = selectedType === type;
          return (
            <Pressable
              key={type}
              accessibilityRole="button"
              testID={`add-account-type-${type}`}
              onPress={() => setSelectedType(type)}
              style={[
                styles.typeCard,
                {
                  borderColor: active
                    ? PRIMARY_RED_COLOR
                    : getColors(theme).cardBorderColor,
                  backgroundColor: active
                    ? PRIMARY_RED_COLOR
                    : getColors(theme).secondaryCardBgColor,
                },
              ]}>
              {type === 'hive' ? (
                <Icon
                  theme={theme}
                  name={Icons.HIVE}
                  width={28}
                  height={28}
                  color={active ? '#fff' : PRIMARY_RED_COLOR}
                />
              ) : (
                <Text
                  style={[
                    styles.evmBadge,
                    {color: active ? '#fff' : PRIMARY_RED_COLOR},
                  ]}>
                  EVM
                </Text>
              )}
              <Text
                style={[
                  styles.typeLabel,
                  {
                    color: active ? '#fff' : getColors(theme).primaryText,
                  },
                ]}>
                {translate(`multichain.filter.${type}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.caption, {color: getColors(theme).secondaryText}]}>
        {translate(
          selectedType === 'hive'
            ? 'multichain.chose_add_method'
            : 'multichain.evm_chose_add_method',
        )}
      </Text>

      {selectedType === 'hive' ? (
        <View style={styles.menu}>
          <MenuItem
            labelTranslationKey="multichain.add_by_keys"
            theme={theme}
            onPress={() =>
              navigation.navigate('AddAccountFromWalletScreen', {wallet: true})
            }
            iconImage={
              <Icon name={Icons.ADD_ACCOUNT} color={PRIMARY_RED_COLOR} />
            }
            drawBottomLine
          />
          {hasHiveAccounts && (
            <>
              <MenuItem
                labelTranslationKey="multichain.add_by_auth"
                theme={theme}
                onPress={() =>
                  navigation.navigate('AddAccountFromWalletScreenByAuth', {
                    wallet: true,
                  })
                }
                iconImage={
                  <Icon name={Icons.ACCOUNT} color={PRIMARY_RED_COLOR} />
                }
                drawBottomLine
              />
              <MenuItem
                labelTranslationKey="navigation.create_account"
                theme={theme}
                onPress={() =>
                  navigation.navigate('CreateAccountFromWalletScreenPageOne', {
                    wallet: true,
                  })
                }
                iconImage={
                  <Icon name={Icons.CREATE_ACCOUNT} color={PRIMARY_RED_COLOR} />
                }
                drawBottomLine
              />
            </>
          )}
          <MenuItem
            labelTranslationKey="multichain.import_from_qr"
            theme={theme}
            onPress={() =>
              navigation.navigate('ScanQRScreen', {wallet: true})
            }
            iconImage={<Icon name={Icons.SCANNER} color={PRIMARY_RED_COLOR} />}
          />
        </View>
      ) : (
        <View style={styles.menu}>
          <MenuItem
            labelTranslationKey="evm.add.import_seed"
            theme={theme}
            onPress={() => navigation.navigate('ImportEvmFromSeedScreen')}
            iconImage={
              <Icon name={Icons.ADD_ACCOUNT} color={PRIMARY_RED_COLOR} />
            }
            drawBottomLine
          />
          <MenuItem
            labelTranslationKey="evm.add.import_key"
            theme={theme}
            onPress={() => navigation.navigate('ImportEvmFromKeyScreen')}
            iconImage={
              <Icon name={Icons.ACCOUNT_KEY} color={PRIMARY_RED_COLOR} />
            }
            drawBottomLine
          />
          <MenuItem
            labelTranslationKey="evm.add.create"
            theme={theme}
            onPress={() => navigation.navigate('CreateEvmWalletScreen')}
            iconImage={
              <Icon name={Icons.CREATE_ACCOUNT} color={PRIMARY_RED_COLOR} />
            }
          />
        </View>
      )}
    </ScrollView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      paddingBottom: 24,
      gap: 16,
    },
    typeRow: {
      flexDirection: 'row',
      columnGap: 12,
      paddingHorizontal: MARGIN_PADDING,
      paddingTop: 8,
    },
    typeCard: {
      flex: 1,
      minHeight: 88,
      borderWidth: 1,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      rowGap: 8,
      paddingVertical: 16,
    },
    typeLabel: {
      ...button_link_primary_medium,
      fontSize: 15,
    },
    evmBadge: {
      fontSize: 16,
      fontWeight: '700',
    },
    caption: {
      ...button_link_primary_medium,
      fontSize: 13,
      paddingHorizontal: MARGIN_PADDING,
    },
    menu: {
      paddingHorizontal: 0,
    },
  });

export default AddAccountChooser;
