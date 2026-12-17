import CustomEvmNetworkForm from 'components/evm/CustomEvmNetworkForm';
import EvmRpcNodes from 'components/evm/EvmRpcNodes';
import {useEvmNetwork} from 'hooks/useEvmNetwork';
import React, {useEffect, useState} from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useThemeContext} from 'src/context/theme.context';
import {PRIMARY_RED_COLOR} from 'src/styles/colors';
import {getCardStyle} from 'src/styles/card';
import {getColors} from 'src/styles/colors';
import {body_primary_body_2} from 'src/styles/typography';
import {
  EvmChainQrFormValues,
  consumePendingEvmChainQrDraft,
  subscribePendingEvmChainQrDraft,
} from 'utils/evm/evm-chain-qr.utils';
import {
  EvmNetwork,
  removeCustomEvmNetwork,
} from 'utils/evm/evm-network.utils';
import {
  addEvmChainToSetup,
  ensureEvmSetupChains,
  subscribeEvmSetupChains,
} from 'utils/evm/evm-setup-chains.utils';
import {translate} from 'utils/localize';
import {navigate} from 'utils/navigation.utils';

/**
 * Chain control for the EVM header. The switcher lists enabled chains.
 * Manage chains shows the catalog, and enabling a chain also selects it.
 */
export default function EvmNetworkSelector() {
  const {theme} = useThemeContext();
  const {network, networks, select} = useEvmNetwork();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<'list' | 'manage' | 'add' | 'rpc'>('list');
  const [chainDraft, setChainDraft] = useState<EvmChainQrFormValues | null>(
    null,
  );
  const [setupIds, setSetupIds] = useState<number[]>([]);
  const [search, setSearch] = useState('');
  const [showTestnets, setShowTestnets] = useState(false);
  const colors = getColors(theme);

  useEffect(() => {
    let cancelled = false;
    void ensureEvmSetupChains().then((ids) => {
      if (!cancelled) setSetupIds(ids);
    });
    const unsubscribe = subscribeEvmSetupChains((ids) => {
      if (!cancelled) setSetupIds(ids);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const openDraft = () => {
      const draft = consumePendingEvmChainQrDraft();
      if (!draft) return;
      setChainDraft(draft);
      setPanel('add');
      setOpen(true);
    };
    openDraft();
    return subscribePendingEvmChainQrDraft(openDraft);
  }, []);

  const close = () => {
    setChainDraft(null);
    setSearch('');
    setPanel('list');
    setOpen(false);
  };

  const enabledNetworks = setupIds
    .map((chainId) => networks.find((item) => item.chainId === chainId))
    .filter((item): item is EvmNetwork => !!item);
  if (!enabledNetworks.some((item) => item.chainId === network.chainId)) {
    enabledNetworks.push(network);
  }
  const query = search.trim().toLowerCase();
  const matchesQuery = (item: EvmNetwork) =>
    !query ||
    item.name.toLowerCase().includes(query) ||
    item.symbol.toLowerCase().includes(query) ||
    String(item.chainId).includes(query);
  const catalogNetworks = networks.filter((item) => !item.custom);
  const popularNetworks = catalogNetworks.filter(
    (item) => !item.testnet && matchesQuery(item),
  );
  const testnetNetworks = catalogNetworks.filter(
    (item) => !!item.testnet && matchesQuery(item),
  );
  const customNetworks = networks.filter(
    (item) => item.custom && matchesQuery(item),
  );
  const showTestnetSection =
    showTestnets || (!!query && testnetNetworks.length > 0);
  const enabled = new Set(setupIds);
  enabled.add(network.chainId);

  const onImportQr = () => {
    setPanel('list');
    setOpen(false);
    setTimeout(() => {
      navigate('ScanQRFromWalletScreen', {wallet: true});
    }, 300);
  };

  const onSelect = (item: EvmNetwork) => {
    void select(item.chainId);
    close();
  };

  const onManageSelect = (item: EvmNetwork) => {
    if (!enabled.has(item.chainId)) {
      void addEvmChainToSetup(item.chainId);
    }
    void select(item.chainId);
  };

  const onDelete = (item: EvmNetwork) => {
    Alert.alert(
      translate('evm.network.custom.delete'),
      translate('evm.network.custom.delete_confirm', {name: item.name}),
      [
        {text: translate('evm.network.custom.cancel'), style: 'cancel'},
        {
          text: translate('evm.network.custom.delete'),
          style: 'destructive',
          onPress: () => {
            void removeCustomEvmNetwork(item.chainId);
          },
        },
      ],
    );
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translate('evm.network.label')}
        onPress={() => setOpen(true)}
        style={[styles.chip, {borderColor: colors.cardBorderColor}]}>
        <Text style={[styles.chipText, {color: colors.primaryText}]}>
          {network.name}
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => (panel === 'list' ? close() : setPanel('list'))}>
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropTouch} onPress={close} />
          <View style={[getCardStyle(theme).defaultCardItem, styles.sheet]}>
            <Text style={[styles.title, {color: colors.primaryText}]}>
              {translate(
                panel === 'add'
                  ? 'evm.network.custom.title'
                  : panel === 'rpc'
                    ? 'evm.network.rpc.title'
                    : panel === 'manage'
                      ? 'evm.network.manage'
                      : 'evm.network.label',
              )}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {panel === 'add' ? (
                <CustomEvmNetworkForm
                  key={
                    chainDraft
                      ? `qr-${chainDraft.chainId}-${chainDraft.name}`
                      : 'manual'
                  }
                  initial={chainDraft ?? undefined}
                  onCancel={() => {
                    setChainDraft(null);
                    setPanel('list');
                  }}
                  onSaved={() => {
                    setChainDraft(null);
                    setPanel('list');
                  }}
                />
              ) : panel === 'rpc' ? (
                <EvmRpcNodes network={network} onClose={() => setPanel('list')} />
              ) : panel === 'manage' ? (
                <>
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder={translate('evm.network.search')}
                    placeholderTextColor={colors.secondaryText}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[
                      styles.search,
                      {
                        color: colors.primaryText,
                        borderColor: colors.cardBorderColor,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={() => setShowTestnets((current) => !current)}
                    style={styles.add}>
                    <Text style={[styles.link, {color: colors.primaryText}]}>
                      {showTestnets ? '✓ ' : ''}
                      {translate('evm.network.show_testnets')}
                    </Text>
                  </Pressable>
                  {!!query &&
                  popularNetworks.length === 0 &&
                  (!showTestnetSection || testnetNetworks.length === 0) &&
                  customNetworks.length === 0 ? (
                    <Text style={[styles.rowLabel, {color: colors.secondaryText}]}>
                      {translate('evm.network.empty')}
                    </Text>
                  ) : null}
                  {popularNetworks.length > 0 ? (
                    <Text style={[styles.section, {color: colors.secondaryText}]}>
                      {translate('evm.network.popular')}
                    </Text>
                  ) : null}
                  {popularNetworks.map((item) => (
                    <ManageChainRow
                      key={item.chainId}
                      item={item}
                      enabled={enabled.has(item.chainId)}
                      color={colors.primaryText}
                      onPress={() => onManageSelect(item)}
                    />
                  ))}
                  {showTestnetSection && testnetNetworks.length > 0 ? (
                    <Text style={[styles.section, {color: colors.secondaryText}]}>
                      {translate('evm.network.testnets')}
                    </Text>
                  ) : null}
                  {showTestnetSection
                    ? testnetNetworks.map((item) => (
                        <ManageChainRow
                          key={item.chainId}
                          item={item}
                          enabled={enabled.has(item.chainId)}
                          color={colors.primaryText}
                          onPress={() => onManageSelect(item)}
                        />
                      ))
                    : null}
                  <Text style={[styles.section, {color: colors.secondaryText}]}>
                    {translate('evm.network.custom_chains')}
                  </Text>
                  {customNetworks.map((item) => (
                    <View key={item.chainId} style={styles.row}>
                      <Pressable
                        style={styles.rowLabelWrap}
                        onPress={() => onManageSelect(item)}>
                        <Text style={[styles.rowLabel, {color: colors.primaryText}]}>
                          {item.name}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => onDelete(item)}
                        accessibilityRole="button"
                        accessibilityLabel={translate('evm.network.custom.delete')}>
                        <Text style={styles.delete}>
                          {translate('evm.network.custom.delete')}
                        </Text>
                      </Pressable>
                    </View>
                  ))}
                  <Pressable
                    onPress={() => {
                      setChainDraft(null);
                      setPanel('add');
                    }}
                    accessibilityRole="button"
                    style={styles.add}>
                    <Text style={[styles.link, {color: colors.primaryText}]}>
                      {translate('evm.network.custom.add')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={onImportQr}
                    accessibilityRole="button"
                    style={styles.add}>
                    <Text style={[styles.link, {color: colors.primaryText}]}>
                      {translate('evm.network.custom.import_qr')}
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  {enabledNetworks.map((item) => {
                    const selected = item.chainId === network.chainId;
                    return (
                      <View key={item.chainId} style={styles.row}>
                        <Pressable
                          style={styles.rowLabelWrap}
                          onPress={() => onSelect(item)}>
                          <Text
                            style={[
                              styles.rowLabel,
                              {color: colors.primaryText},
                              selected && styles.selected,
                            ]}>
                            {item.name}
                            {item.testnet
                              ? ` · ${translate('evm.network.testnet')}`
                              : ''}
                          </Text>
                        </Pressable>
                        {item.custom ? (
                          <Pressable
                            onPress={() => onDelete(item)}
                            accessibilityRole="button"
                            accessibilityLabel={translate(
                              'evm.network.custom.delete',
                            )}>
                            <Text style={styles.delete}>
                              {translate('evm.network.custom.delete')}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  })}
                  <Pressable
                    onPress={() => setPanel('rpc')}
                    accessibilityRole="button"
                    style={styles.add}>
                    <Text style={[styles.link, {color: colors.primaryText}]}>
                      {translate('evm.network.rpc.title')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setPanel('manage')}
                    accessibilityRole="button"
                    style={styles.add}>
                    <Text style={[styles.link, {color: colors.primaryText}]}>
                      {translate('evm.network.manage')}
                    </Text>
                  </Pressable>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const ManageChainRow = ({
  item,
  enabled,
  color,
  onPress,
}: {
  item: EvmNetwork;
  enabled: boolean;
  color: string;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} style={styles.row}>
    <Text style={[styles.rowLabel, {color}, !enabled && styles.disabled]}>
      {enabled ? '✓ ' : ''}
      {item.name}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  chipText: {
    ...body_primary_body_2,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  backdropTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    padding: 16,
    borderRadius: 16,
    maxHeight: '80%',
  },
  title: {
    ...body_primary_body_2,
    marginBottom: 8,
  },
  section: {
    ...body_primary_body_2,
    marginTop: 8,
    opacity: 0.7,
  },
  search: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  disabled: {opacity: 0.55},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  rowLabelWrap: {
    flex: 1,
  },
  rowLabel: {
    ...body_primary_body_2,
  },
  delete: {
    ...body_primary_body_2,
    color: PRIMARY_RED_COLOR,
    marginLeft: 8,
  },
  add: {
    paddingVertical: 12,
  },
  link: {
    ...body_primary_body_2,
  },
  selected: {
    fontWeight: '700',
  },
});
