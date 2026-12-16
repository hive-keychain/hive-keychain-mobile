import {reorderAccounts} from 'actions/accounts';
import {reorderVisibleEvmAccounts} from 'actions/evmAccounts';
import {loadAccount} from 'actions/hive';
import {selectActiveEvmAddress} from 'actions/evmWallet';
import Icon from 'components/hive/Icon';
import UserProfilePicture from 'components/ui/UserProfilePicture';
import {useAppDispatch, useAppSelector} from 'hooks/redux';
import React, {ComponentProps, useCallback, useEffect, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Chain, useChainContext} from 'src/context/multichain.context';
import {Theme, useThemeContext} from 'src/context/theme.context';
import {Icons} from 'src/enums/icons.enum';
import {PRIMARY_RED_COLOR, getColors} from 'src/styles/colors';
import {MARGIN_PADDING} from 'src/styles/spacing';
import {button_link_primary_medium} from 'src/styles/typography';
import {setEvmUiIntent} from 'utils/evm/evm-ui-intent.utils';
import {
  AccountSelectorOrderRef,
  displayOrderFromDropdownValues,
  evmOrderPairsFromDisplayOrder,
  hiveAccountsFromDisplayOrder,
  loadAccountSelectorDisplayOrder,
  resolveAccountSelectorDisplayOrder,
  saveAccountSelectorDisplayOrder,
  sortSelectorItemsByDisplayOrder,
} from 'utils/multichain/account-selector-order.utils';
import {
  MultichainAccountFilter,
  MultichainSelectorListItem,
  buildMultichainSelectorItems,
  parseMultichainSelectorValue,
  resolveSelectedMultichainItem,
} from 'utils/multichain/account-selector.utils';
import {translate} from 'utils/localize';
import {navigate} from 'utils/navigation.utils';
import DropdownModal, {DropdownModalItem} from './DropdownModal';

const toDropdownItem = (
  item: MultichainSelectorListItem,
  theme: Theme,
): DropdownModalItem => ({
  value: item.value,
  label: item.label,
  copyValue: item.copyValue,
  icon:
    item.kind === 'hive' ? (
      <UserProfilePicture username={item.copyValue} style={styles.avatar} />
    ) : (
      <View
        style={[
          styles.chainBadge,
          {backgroundColor: getColors(theme).cardBorderColor},
        ]}>
        <Text
          style={[styles.chainBadgeText, {color: getColors(theme).primaryText}]}>
          EVM
        </Text>
      </View>
    ),
});

type Props = Partial<ComponentProps<typeof DropdownModal>>;

/** Extension-style: Hive | EVM toggles (tap again → all). No separate All chip. */
type TypeFilter = 'all' | 'hive' | 'evm';

const MultichainAccountSelector = ({...props}: Props) => {
  const dispatch = useAppDispatch();
  const {chain, setChain} = useChainContext();
  const {theme} = useThemeContext();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [displayOrder, setDisplayOrder] = useState<AccountSelectorOrderRef[]>(
    [],
  );

  const hiveAccounts = useAppSelector((state) => state.accounts);
  const evmAccounts = useAppSelector((state) => state.evmAccounts);
  const activeHiveName = useAppSelector((state) => state.activeAccount.name);
  const activeEvmAddress = useAppSelector((state) => state.activeEvm.address);

  const visibleEvmAccounts = useMemo(
    () => evmAccounts.filter((account) => !account.hide),
    [evmAccounts],
  );

  const hasHiveAccounts = hiveAccounts.length > 0;
  const hasVisibleEvm = visibleEvmAccounts.length > 0;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await loadAccountSelectorDisplayOrder();
      if (cancelled) return;
      setDisplayOrder(
        resolveAccountSelectorDisplayOrder(
          saved,
          hiveAccounts,
          visibleEvmAccounts,
        ),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [hiveAccounts, visibleEvmAccounts]);

  const allItems = useMemo(() => {
    const built = buildMultichainSelectorItems(
      hiveAccounts,
      visibleEvmAccounts,
      'all',
    );
    return sortSelectorItemsByDisplayOrder(
      built,
      displayOrder,
      visibleEvmAccounts,
    );
  }, [hiveAccounts, visibleEvmAccounts, displayOrder]);

  // Extension: search when ≥2 accounts; type filters when both chains present.
  const showAccountFilters = allItems.length >= 2;
  const showAccountTypeFilters =
    showAccountFilters && hasHiveAccounts && hasVisibleEvm;

  const filter: MultichainAccountFilter =
    showAccountTypeFilters && typeFilter !== 'all' ? typeFilter : 'all';

  const items = useMemo(() => {
    if (filter === 'all') {
      return allItems;
    }
    const built = buildMultichainSelectorItems(
      hiveAccounts,
      visibleEvmAccounts,
      filter,
    );
    return sortSelectorItemsByDisplayOrder(
      built,
      displayOrder,
      visibleEvmAccounts,
    );
  }, [allItems, filter, hiveAccounts, visibleEvmAccounts, displayOrder]);

  const list: DropdownModalItem[] = useMemo(
    () => items.map((item) => toDropdownItem(item, theme)),
    [items, theme],
  );

  const selectedItem = useMemo(
    () =>
      resolveSelectedMultichainItem(
        allItems,
        activeHiveName,
        activeEvmAddress,
        chain === Chain.EVM,
      ),
    [allItems, activeHiveName, activeEvmAddress, chain],
  );

  const selected: DropdownModalItem = selectedItem
    ? toDropdownItem(selectedItem, theme)
    : {value: '', label: translate('common.accounts')};

  const selectedKind: 'hive' | 'evm' =
    selectedItem?.kind === 'evm' || chain === Chain.EVM ? 'evm' : 'hive';

  const onSelected = useCallback(
    (item: DropdownModalItem) => {
      const parsed = parseMultichainSelectorValue(item.value);
      if (!parsed) return;
      if (parsed.kind === 'hive') {
        dispatch(loadAccount(parsed.name, true));
        setChain(Chain.HIVE);
        return;
      }
      dispatch(selectActiveEvmAddress(parsed.address));
      setChain(Chain.EVM);
    },
    [dispatch, setChain],
  );

  const onReorder = useCallback(
    async (reorderedList: DropdownModalItem[]) => {
      // Ignore selection-time callbacks while search has narrowed the list.
      if (reorderedList.length !== items.length) {
        return;
      }
      const nextOrder = displayOrderFromDropdownValues(
        reorderedList.map((item) => item.value),
        hiveAccounts,
        visibleEvmAccounts,
      );
      setDisplayOrder(nextOrder);
      await saveAccountSelectorDisplayOrder(nextOrder);
      dispatch(
        reorderAccounts(hiveAccountsFromDisplayOrder(hiveAccounts, nextOrder)),
      );
      dispatch(
        reorderVisibleEvmAccounts(evmOrderPairsFromDisplayOrder(nextOrder)),
      );
    },
    [dispatch, hiveAccounts, items.length, visibleEvmAccounts],
  );

  const onManageItem = useCallback(
    async (item: DropdownModalItem) => {
      const parsed = parseMultichainSelectorValue(item.value);
      if (!parsed) return;
      if (parsed.kind === 'hive') {
        dispatch(loadAccount(parsed.name, true));
        setChain(Chain.HIVE);
        navigate('Accounts', {screen: 'AccountManagementScreen'});
        return;
      }
      dispatch(selectActiveEvmAddress(parsed.address));
      await setEvmUiIntent('manage');
      setChain(Chain.EVM);
    },
    [dispatch, setChain],
  );

  const onTypeFilterPress = useCallback((next: 'hive' | 'evm') => {
    setTypeFilter((current) => (current === next ? 'all' : next));
  }, []);

  const overlayHeader = useMemo(() => {
    if (!showAccountTypeFilters) {
      return null;
    }
    return (
      <View style={styles.typeFilterRow}>
        {(['hive', 'evm'] as const).map((option) => {
          const active = typeFilter === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              testID={`multichain-filter-${option}`}
              onPress={() => onTypeFilterPress(option)}
              style={[
                styles.typeFilterChip,
                {
                  borderColor: active
                    ? PRIMARY_RED_COLOR
                    : getColors(theme).cardBorderColor,
                  backgroundColor: active
                    ? PRIMARY_RED_COLOR
                    : getColors(theme).secondaryCardBgColor,
                },
              ]}>
              {option === 'hive' ? (
                <Icon
                  theme={theme}
                  name={Icons.HIVE}
                  width={16}
                  height={16}
                  color={active ? '#fff' : getColors(theme).primaryText}
                />
              ) : (
                <Text
                  style={[
                    styles.typeFilterEvm,
                    {
                      color: active ? '#fff' : getColors(theme).primaryText,
                    },
                  ]}>
                  EVM
                </Text>
              )}
              <Text
                style={[
                  styles.typeFilterLabel,
                  {
                    color: active ? '#fff' : getColors(theme).secondaryText,
                  },
                ]}>
                {translate(`multichain.filter.${option}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }, [showAccountTypeFilters, typeFilter, theme, onTypeFilterPress]);

  const overlayFooter = useCallback(
    ({close}: {close: () => void}) => (
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          testID="multichain-add-account"
          onPress={() => {
            close();
            navigate('Accounts', {
              screen: 'AddAccountChooserScreen',
              params: {selectedAccountType: selectedKind},
            });
          }}
          style={[
            styles.footerButton,
            {
              borderColor: getColors(theme).cardBorderColor,
              backgroundColor: getColors(theme).secondaryCardBgColor,
            },
          ]}>
          <Icon
            theme={theme}
            name={Icons.ADD_ACCOUNT}
            width={18}
            height={18}
            color={PRIMARY_RED_COLOR}
          />
          <Text
            style={[
              styles.footerButtonText,
              {color: getColors(theme).primaryText},
            ]}>
            {translate('multichain.add_account')}
          </Text>
          <View style={styles.miniBadges}>
            <View
              style={[
                styles.miniBadge,
                {borderColor: getColors(theme).cardBorderColor},
              ]}>
              <Icon
                theme={theme}
                name={Icons.HIVE}
                width={12}
                height={12}
                color={PRIMARY_RED_COLOR}
              />
            </View>
            <View
              style={[
                styles.miniBadge,
                {borderColor: getColors(theme).cardBorderColor},
              ]}>
              <Text style={styles.miniBadgeEvm}>EVM</Text>
            </View>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          testID="multichain-export-accounts"
          onPress={async () => {
            close();
            if (selectedKind === 'evm') {
              await setEvmUiIntent('export');
              setChain(Chain.EVM);
              return;
            }
            setChain(Chain.HIVE);
            navigate('Accounts', {screen: 'ExportAccountsQRScreen'});
          }}
          style={[
            styles.footerButton,
            styles.footerExport,
            {
              borderColor: getColors(theme).cardBorderColor,
              backgroundColor: getColors(theme).secondaryCardBgColor,
            },
          ]}>
          <Icon
            theme={theme}
            name={Icons.EXPORT}
            width={16}
            height={16}
            color={PRIMARY_RED_COLOR}
          />
          <Text
            style={[
              styles.footerButtonText,
              {color: getColors(theme).primaryText},
            ]}>
            {translate('multichain.export')}
          </Text>
        </Pressable>
      </View>
    ),
    [selectedKind, setChain, theme],
  );

  // Same closed-chip surface as UserDropdown: DropdownModal only.
  return (
    <DropdownModal
      hideLabel
      list={list}
      selected={selected}
      onSelected={onSelected}
      enableSearch={showAccountFilters}
      showSelectedIcon
      copyButtonValue
      canBeReordered
      onReorder={onReorder}
      onManageItem={onManageItem}
      overlayHeader={overlayHeader}
      overlayFooter={overlayFooter}
      pinOverlayFooter
      listItemVariant="card"
      dropdownTitle="common.accounts"
      additionalDropdowContainerStyle={styles.dropdownContainer}
      additionalOverlayStyle={styles.dropdownOverlay}
      dropdownIconScaledSize={{width: 15, height: 15}}
      {...props}
    />
  );
};

const styles = StyleSheet.create({
  avatar: {width: 30, height: 30, borderRadius: 50},
  chainBadge: {
    width: 30,
    height: 30,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chainBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  typeFilterRow: {
    flexDirection: 'row',
    columnGap: 8,
    flexShrink: 0,
  },
  typeFilterChip: {
    borderWidth: 1,
    borderRadius: 16,
    minHeight: 32,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
  },
  typeFilterLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  typeFilterEvm: {
    fontSize: 10,
    fontWeight: '700',
  },
  dropdownContainer: {
    width: '100%',
    padding: 0,
    borderRadius: 30,
  },
  dropdownOverlay: {
    paddingHorizontal: MARGIN_PADDING,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    paddingTop: 8,
    paddingBottom: 4,
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
    borderWidth: 1,
    borderRadius: 16,
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexShrink: 1,
  },
  footerExport: {
    marginLeft: 'auto',
  },
  footerButtonText: {
    ...button_link_primary_medium,
    fontSize: 14,
    flexShrink: 0,
  },
  miniBadges: {
    flexDirection: 'row',
    columnGap: 4,
    marginLeft: 4,
  },
  miniBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBadgeEvm: {
    fontSize: 7,
    fontWeight: '700',
    color: PRIMARY_RED_COLOR,
  },
});

export default MultichainAccountSelector;
