import {
  addNextEvmAddress,
  discoverEvmAddresses,
  forgetEvmAccount,
  hideEvmAccount,
  renameEvmAccount,
} from 'actions/evmAccounts';
import {
  confirmEvmNativeSend,
  prepareEvmNativeSend,
  refreshEvmPending,
} from 'actions/evmWallet';
import EllipticButton from 'components/form/EllipticButton';
import Icon from 'components/hive/Icon';
import Separator from 'components/ui/Separator';
import SquareButton from 'components/ui/SquareButton';
import * as Clipboard from 'expo-clipboard';
import {formatEvmAddress} from 'hive-keychain-commons/lib/evm/address-display.utils';
import moment from 'moment';
import {useAppDispatch, useAppSelector} from 'hooks/redux';
import {useEvmNetwork} from 'hooks/useEvmNetwork';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Toast from 'react-native-root-toast';
import QRCode from 'react-qr-code';
import {useThemeContext} from 'src/context/theme.context';
import {Icons} from 'src/enums/icons.enum';
import {getButtonStyle} from 'src/styles/button';
import {getCardStyle} from 'src/styles/card';
import {PRIMARY_RED_COLOR, getColors} from 'src/styles/colors';
import {MARGIN_PADDING} from 'src/styles/spacing';
import {
  body_primary_body_1,
  body_primary_body_2,
  button_link_primary_medium,
  getFontSizeSmallDevices,
  headerH2Primary,
} from 'src/styles/typography';
import {buildEvmAccountQrUrls} from 'utils/evm/evm-account-qr.utils';
import {
  EVM_NATIVE_BALANCE_RETRY_MS,
  peekCachedEvmNativeBalance,
  readCachedEvmNativeBalance,
  refreshEvmNativeBalance,
} from 'utils/evm/evm-balance-cache.utils';
import {matchesEvmAccountChain} from 'utils/evm/evm-network-coverage.utils';
import {addEvmChainToSetup} from 'utils/evm/evm-setup-chains.utils';
import {
  EvmDiscoveredErc20,
  peekDiscoveredErc20s,
  readDiscoveredErc20s,
  refreshDiscoveredErc20s,
} from 'utils/evm/evm-token-discovery.utils';
import {EvmPendingTx} from 'utils/evm/evm-pending.utils';
import {
  EvmSendEstimate,
  formatEvmNativeBalance,
} from 'utils/evm/evm-transfer.utils';
import {
  EvmUiIntent,
  consumeEvmUiIntent,
  subscribeEvmUiIntent,
} from 'utils/evm/evm-ui-intent.utils';
import {EvmAccountSource} from 'utils/evm/evm-wallet.types';
import {translate} from 'utils/localize';
import {navigate} from 'utils/navigation.utils';
import {requestFreshAuth} from 'utils/secret-auth.utils';

type HomePanel = 'home' | 'send' | 'receive' | 'manage' | 'export';

/**
 * EVM wallet body for the shared Main shell (selector lives in Main header).
 * Manage/export open via account-selector intents — not a separate EVMApp screen.
 */
export default function EvmWalletHome() {
  const dispatch = useAppDispatch();
  const {theme} = useThemeContext();
  const {width} = useWindowDimensions();
  const {network} = useEvmNetwork();
  const evmAccounts = useAppSelector((state) => state.evmAccounts);
  const activeAddress = useAppSelector((state) => state.activeEvm.address);
  const pending = useAppSelector((state) => state.evmPending);
  const mk = useAppSelector((state) => state.auth.mk);

  const [panel, setPanel] = useState<HomePanel>('home');
  const [busy, setBusy] = useState(false);
  const [balanceDisplay, setBalanceDisplay] = useState<string | null>(null);
  const [balanceUnavailable, setBalanceUnavailable] = useState(false);
  const [balanceUpdatedAt, setBalanceUpdatedAt] = useState<number | null>(null);
  const [tokens, setTokens] = useState<EvmDiscoveredErc20[] | null>(null);
  const [tokensUpdatedAt, setTokensUpdatedAt] = useState<number | null>(null);
  const [tokenStatus, setTokenStatus] = useState<
    'loading' | 'ready' | 'cached' | 'unavailable'
  >('loading');
  const [sendTo, setSendTo] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [estimate, setEstimate] = useState<EvmSendEstimate | null>(null);
  const [exportQrPages, setExportQrPages] = useState<string[]>([]);
  const [exportPageIndex, setExportPageIndex] = useState(0);
  const [pinInput, setPinInput] = useState('');
  const [awaitingExportPin, setAwaitingExportPin] = useState(false);
  const [nicknameDrafts, setNicknameDrafts] = useState<Record<string, string>>(
    {},
  );
  const [nativeExpanded, setNativeExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const textColor = {color: getColors(theme).secondaryText};
  const inputStyle = [
    styles.input,
    {
      color: getColors(theme).secondaryText,
      borderColor: getColors(theme).cardBorderColor,
      backgroundColor: getColors(theme).secondaryCardBgColor,
    },
  ];

  const openAddChooser = useCallback(() => {
    navigate('Accounts', {
      screen: 'AddAccountChooserScreen',
      params: {selectedAccountType: 'evm'},
    });
  }, []);

  const applyIntent = useCallback(
    (intent: EvmUiIntent) => {
      if (intent === 'manage' || intent === 'export') {
        setPanel(intent);
        return;
      }
      if (intent === 'add_restore') {
        navigate('Accounts', {screen: 'ImportEvmFromSeedScreen'});
        return;
      }
      if (intent === 'add_import') {
        navigate('Accounts', {screen: 'ImportEvmFromKeyScreen'});
        return;
      }
      if (intent === 'add_create') {
        navigate('Accounts', {screen: 'CreateEvmWalletScreen'});
        return;
      }
      openAddChooser();
    },
    [openAddChooser],
  );

  useEffect(() => {
    let cancelled = false;
    void consumeEvmUiIntent().then((intent) => {
      if (!cancelled && intent) {
        applyIntent(intent);
      }
    });
    const unsubscribe = subscribeEvmUiIntent((intent) => {
      void consumeEvmUiIntent();
      applyIntent(intent);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [applyIntent]);

  const activeAccount = useMemo(
    () =>
      evmAccounts.find(
        (account) =>
          activeAddress &&
          account.address.toLowerCase() === activeAddress.toLowerCase(),
      ) ?? evmAccounts[0],
    [evmAccounts, activeAddress],
  );

  const networkRef = useRef(network);
  const accountRef = useRef(activeAccount);
  networkRef.current = network;
  accountRef.current = activeAccount;

  const seedIds = useMemo(
    () =>
      Array.from(
        new Set(
          evmAccounts
            .filter((account) => account.source === EvmAccountSource.SEED)
            .map((account) => account.seedId),
        ),
      ),
    [evmAccounts],
  );

  const openPending = useMemo(
    () =>
      pending.filter(
        (item) =>
          activeAccount &&
          item.from.toLowerCase() === activeAccount.address.toLowerCase() &&
          item.chainId === network.chainId &&
          (item.status === 'pending' || item.status === 'unresolved'),
      ),
    [pending, activeAccount, network.chainId],
  );

  const showBalance = useCallback(
    (
      expected: {chainId: number; address: string},
      isCurrent: () => boolean,
      view: Awaited<ReturnType<typeof refreshEvmNativeBalance>>,
    ) => {
      if (!isCurrent() || view.status === 'stale') return;
      const scope = view.status === 'unavailable' ? view : view.balance;
      if (!matchesEvmAccountChain(expected, scope)) return;
      if (view.status === 'unavailable') {
        setBalanceUnavailable(true);
        setBalanceDisplay(null);
        setBalanceUpdatedAt(null);
        return;
      }
      setBalanceUnavailable(false);
      setBalanceDisplay(view.balance.display);
      setBalanceUpdatedAt(view.balance.updatedAt);
    },
    [],
  );

  const applyBalance = useCallback(
    async (
      expected: {chainId: number; address: string},
      isCurrent: () => boolean,
    ) => {
      const view = await refreshEvmNativeBalance(
        expected.address,
        expected.chainId,
      );
      showBalance(expected, isCurrent, view);
      return view.status;
    },
    [showBalance],
  );

  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    setEstimate(null);
    const address = activeAccount?.address;
    if (!address) {
      setBalanceDisplay(null);
      setBalanceUnavailable(false);
      setBalanceUpdatedAt(null);
      return;
    }
    const expected = {chainId: network.chainId, address};
    const peeked = peekCachedEvmNativeBalance(
      expected.address,
      expected.chainId,
    );
    if (peeked) {
      setBalanceUnavailable(false);
      setBalanceDisplay(peeked.display);
      setBalanceUpdatedAt(peeked.updatedAt);
    } else {
      setBalanceDisplay(null);
      setBalanceUnavailable(false);
      setBalanceUpdatedAt(null);
    }
    const isCurrent = () =>
      !cancelled &&
      networkRef.current.chainId === expected.chainId &&
      accountRef.current?.address?.toLowerCase() ===
        expected.address.toLowerCase();
    void (async () => {
      const cached = await readCachedEvmNativeBalance(
        expected.address,
        expected.chainId,
      );
      if (cached && isCurrent()) {
        setBalanceUnavailable(false);
        setBalanceDisplay(cached.display);
        setBalanceUpdatedAt(cached.updatedAt);
      }
      const status = await applyBalance(expected, isCurrent);
      if (!isCurrent() || status === 'fresh' || status === 'stale') return;
      retryTimer = setTimeout(() => {
        if (!isCurrent()) return;
        void applyBalance(expected, isCurrent);
      }, EVM_NATIVE_BALANCE_RETRY_MS);
    })();
    dispatch(refreshEvmPending());
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [activeAccount?.address, network.chainId, dispatch, applyBalance]);

  useEffect(() => {
    if (!activeAccount?.address) return;
    void addEvmChainToSetup(network.chainId);
  }, [activeAccount?.address, network.chainId]);

  const showTokens = useCallback(
    (
      expected: {chainId: number; address: string},
      isCurrent: () => boolean,
      view: Awaited<ReturnType<typeof refreshDiscoveredErc20s>>,
    ) => {
      if (!isCurrent() || view.status === 'unsupported') return;
      if (view.status === 'stale') {
        setTokenStatus((status) =>
          status === 'loading' ? 'unavailable' : status,
        );
        return;
      }
      if (
        view.chainId !== expected.chainId ||
        view.address.toLowerCase() !== expected.address.toLowerCase()
      ) {
        return;
      }
      if (view.status === 'unavailable') {
        setTokens(null);
        setTokensUpdatedAt(null);
        setTokenStatus('unavailable');
        return;
      }
      setTokens(view.tokens);
      setTokensUpdatedAt(view.updatedAt);
      setTokenStatus(view.status === 'cached' ? 'cached' : 'ready');
    },
    [],
  );

  const applyTokens = useCallback(
    async (
      expected: {chainId: number; address: string},
      isCurrent: () => boolean,
    ) => {
      const view = await refreshDiscoveredErc20s(
        networkRef.current,
        expected.address,
      );
      showTokens(expected, isCurrent, view);
      return view.status;
    },
    [showTokens],
  );

  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const address = activeAccount?.address;
    if (!address || network.custom) {
      setTokens(null);
      setTokensUpdatedAt(null);
      setTokenStatus('loading');
      return;
    }
    const expected = {chainId: network.chainId, address};
    const peeked = peekDiscoveredErc20s(expected.address, expected.chainId);
    if (peeked) {
      setTokens(peeked.response);
      setTokensUpdatedAt(peeked.updatedAt);
      setTokenStatus('ready');
    } else {
      setTokens(null);
      setTokensUpdatedAt(null);
      setTokenStatus('loading');
    }
    const isCurrent = () =>
      !cancelled &&
      !networkRef.current.custom &&
      networkRef.current.chainId === expected.chainId &&
      accountRef.current?.address?.toLowerCase() ===
        expected.address.toLowerCase();
    void (async () => {
      const cached = await readDiscoveredErc20s(
        expected.address,
        expected.chainId,
      );
      if (cached && isCurrent()) {
        setTokens(cached.response);
        setTokensUpdatedAt(cached.updatedAt);
        setTokenStatus('ready');
      }
      const status = await applyTokens(expected, isCurrent);
      if (
        !isCurrent() ||
        status === 'fresh' ||
        status === 'stale' ||
        status === 'unsupported'
      ) {
        return;
      }
      retryTimer = setTimeout(() => {
        if (!isCurrent()) return;
        void applyTokens(expected, isCurrent);
      }, EVM_NATIVE_BALANCE_RETRY_MS);
    })();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [activeAccount?.address, network.chainId, network.custom, applyTokens]);

  const onEstimate = async () => {
    const chainId = network.chainId;
    const from = activeAccount?.address;
    if (!from) return;
    setBusy(true);
    try {
      const next = await dispatch(prepareEvmNativeSend(sendTo, sendAmount));
      if (
        !next ||
        next.chainId !== chainId ||
        next.from.toLowerCase() !== from.toLowerCase() ||
        networkRef.current.chainId !== chainId ||
        accountRef.current?.address?.toLowerCase() !== from.toLowerCase()
      ) {
        return;
      }
      setEstimate(next);
    } finally {
      setBusy(false);
    }
  };

  const onConfirmSend = async () => {
    if (!estimate) return;
    setBusy(true);
    try {
      const record = await dispatch(
        confirmEvmNativeSend(sendTo, sendAmount, estimate),
      );
      if (record) {
        setSendTo('');
        setSendAmount('');
        setEstimate(null);
        setPanel('home');
        const address = activeAccount?.address;
        if (address) {
          await applyBalance(
            {chainId: network.chainId, address},
            () =>
              networkRef.current.chainId === network.chainId &&
              accountRef.current?.address?.toLowerCase() ===
                address.toLowerCase(),
          );
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const clearExport = () => {
    setExportQrPages([]);
    setExportPageIndex(0);
    setAwaitingExportPin(false);
    setPinInput('');
  };

  const revealExport = async (pin?: string) => {
    if (!mk || busy) return;
    const exportable = evmAccounts.filter(
      (account) =>
        account.source === EvmAccountSource.SEED ||
        account.source === EvmAccountSource.IMPORTED,
    );
    if (!exportable.length) return;
    setBusy(true);
    try {
      const auth = await requestFreshAuth({
        promptKey: 'unlock.authenticate',
        pin,
      });
      if (auth === 'pin_required') {
        setAwaitingExportPin(true);
        return;
      }
      if (auth !== 'authenticated') {
        Toast.show(translate('keys.export_auth_cancelled'));
        clearExport();
        return;
      }
      const pages = await buildEvmAccountQrUrls(mk, exportable);
      setExportQrPages(pages);
      setExportPageIndex(0);
      setAwaitingExportPin(false);
      setPinInput('');
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = (item: EvmPendingTx) =>
    translate(`evm.pending.status_${item.status}`);

  if (!activeAccount) {
    return (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.box}
        keyboardShouldPersistTaps="handled">
        <Text style={textColor}>{translate('evm.preview')}</Text>
        <EllipticButton
          title={translate('multichain.add_account')}
          onPress={openAddChooser}
        />
      </ScrollView>
    );
  }

  if (panel === 'receive') {
    return (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.box}
        keyboardShouldPersistTaps="handled">
        <Text style={[styles.section, textColor]}>
          {translate('evm.receive.title')}
        </Text>
        <Text style={textColor}>
          {translate('evm.receive.hint', {
            symbol: network.symbol,
            network: network.name,
          })}
        </Text>
        <QRCode value={activeAccount.address} size={200} />
        <Text selectable style={textColor}>
          {activeAccount.address}
        </Text>
        <EllipticButton
          title={translate('evm.receive.copy')}
          onPress={async () => {
            await Clipboard.setStringAsync(activeAccount.address);
            Toast.show(translate('evm.receive.copied'));
          }}
        />
        <EllipticButton
          title={translate('common.close')}
          onPress={() => setPanel('home')}
        />
      </ScrollView>
    );
  }

  if (panel === 'send') {
    return (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.box}
        keyboardShouldPersistTaps="handled">
        <Text style={[styles.section, textColor]}>
          {translate('evm.send.title')}
        </Text>
        <TextInput
          style={inputStyle}
          value={sendTo}
          onChangeText={setSendTo}
          placeholder={translate('evm.send.to')}
          placeholderTextColor={getColors(theme).secondaryText}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextInput
          style={inputStyle}
          value={sendAmount}
          onChangeText={(value) => {
            setSendAmount(value);
            setEstimate(null);
          }}
          placeholder={translate('evm.send.amount')}
          placeholderTextColor={getColors(theme).secondaryText}
          keyboardType="decimal-pad"
        />
        {estimate && (
          <Text style={textColor}>
            {translate('evm.send.fee')}:{' '}
            {formatEvmNativeBalance(estimate.estimatedFeeWei)}{' '}
            {network.symbol}
          </Text>
        )}
        {!estimate ? (
          <EllipticButton
            title={translate('evm.send.estimate')}
            onPress={onEstimate}
            disabled={busy || !sendTo.trim() || !sendAmount.trim()}
          />
        ) : (
          <EllipticButton
            title={translate('evm.send.confirm')}
            onPress={onConfirmSend}
            disabled={busy}
          />
        )}
        <EllipticButton
          title={translate('common.close')}
          onPress={() => {
            setEstimate(null);
            setPanel('home');
          }}
        />
      </ScrollView>
    );
  }

  if (panel === 'manage') {
    return (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.box}
        keyboardShouldPersistTaps="handled">
        <Text style={[styles.section, textColor]}>
          {translate('evm.accounts.title')}
        </Text>
        {evmAccounts.map((account) => {
          const draftKey = `${account.seedId}:${account.id}`;
          const draft =
            nicknameDrafts[draftKey] ?? account.nickname ?? '';
          return (
            <View key={account.address} style={styles.manageRow}>
              <Text selectable style={textColor}>
                {formatEvmAddress(account.address)}
                {activeAccount?.address === account.address
                  ? ` · ${translate('evm.accounts.active')}`
                  : ''}
                {account.hide ? ` · ${translate('evm.manage.hidden_label')}` : ''}
              </Text>
              <TextInput
                style={inputStyle}
                value={draft}
                onChangeText={(value) =>
                  setNicknameDrafts((prev) => ({...prev, [draftKey]: value}))
                }
                placeholder={translate('evm.manage.rename_placeholder')}
                placeholderTextColor={getColors(theme).secondaryText}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <EllipticButton
                title={translate('evm.manage.rename')}
                onPress={() =>
                  dispatch(
                    renameEvmAccount(account.seedId, account.id, draft),
                  )
                }
                disabled={busy}
              />
              {account.source === EvmAccountSource.SEED && (
                <EllipticButton
                  title={translate(
                    account.hide
                      ? 'evm.manage.show'
                      : 'evm.manage.hide',
                  )}
                  onPress={() =>
                    dispatch(
                      hideEvmAccount(
                        account.seedId,
                        account.id,
                        !account.hide,
                      ),
                    )
                  }
                  disabled={busy}
                />
              )}
              <EllipticButton
                title={translate('evm.manage.remove')}
                onPress={() =>
                  dispatch(forgetEvmAccount(account.seedId, account.id))
                }
                disabled={busy}
              />
            </View>
          );
        })}
        {seedIds.map((seedId) => (
          <View key={`seed-actions-${seedId}`} style={styles.manageRow}>
            <EllipticButton
              title={
                busy
                  ? translate('evm.manage.discover_working')
                  : translate('evm.manage.discover')
              }
              onPress={async () => {
                if (busy) return;
                setBusy(true);
                try {
                  await dispatch(discoverEvmAddresses(seedId));
                } finally {
                  setBusy(false);
                }
              }}
              disabled={busy}
            />
            <EllipticButton
              title={translate('evm.manage.add_next')}
              onPress={() => dispatch(addNextEvmAddress(seedId))}
              disabled={busy}
            />
          </View>
        ))}
        <EllipticButton
          title={translate('common.close')}
          onPress={() => setPanel('home')}
        />
      </ScrollView>
    );
  }

  if (panel === 'export') {
    const exportQr = exportQrPages[exportPageIndex];
    return (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.box}
        keyboardShouldPersistTaps="handled">
        <Text style={[styles.section, textColor]}>
          {translate('evm.qr.export')}
        </Text>
        <Text style={textColor}>{translate('evm.qr.export_hint')}</Text>
        {exportQr ? (
          <>
            {exportQrPages.length > 1 && (
              <Text style={textColor}>
                {translate('evm.qr.page', {
                  index: exportPageIndex + 1,
                  total: exportQrPages.length,
                })}
              </Text>
            )}
            <QRCode value={exportQr} size={220} />
            {exportQrPages.length > 1 && (
              <View style={styles.manageRow}>
                <EllipticButton
                  title={translate('common.previous')}
                  onPress={() =>
                    setExportPageIndex((index) => Math.max(0, index - 1))
                  }
                  disabled={exportPageIndex === 0}
                />
                <EllipticButton
                  title={translate('common.next')}
                  onPress={() =>
                    setExportPageIndex((index) =>
                      Math.min(exportQrPages.length - 1, index + 1),
                    )
                  }
                  disabled={exportPageIndex >= exportQrPages.length - 1}
                />
              </View>
            )}
          </>
        ) : awaitingExportPin ? (
          <>
            <TextInput
              style={inputStyle}
              value={pinInput}
              onChangeText={setPinInput}
              placeholder={translate('unlock.enterPIN')}
              placeholderTextColor={getColors(theme).secondaryText}
              keyboardType="number-pad"
              secureTextEntry
            />
            <EllipticButton
              title={translate('keys.pin_submit')}
              onPress={() => revealExport(pinInput)}
              disabled={busy || !pinInput.trim()}
            />
          </>
        ) : (
          <EllipticButton
            title={translate('evm.qr.auth_to_show')}
            onPress={() => revealExport()}
            disabled={busy}
          />
        )}
        <EllipticButton
          title={translate('common.close')}
          onPress={() => {
            clearExport();
            setPanel('home');
          }}
        />
      </ScrollView>
    );
  }

  const balanceLabel = balanceUnavailable
    ? translate('evm.balance.unavailable')
    : (balanceDisplay ?? '…');
  const operationStyles = getButtonStyle(
    theme,
    width,
  ).getOperationButtonStylesheet();
  const colors = getColors(theme);
  const onRefresh = async () => {
    const address = activeAccount?.address;
    if (!address) return;
    const expected = {chainId: network.chainId, address};
    setRefreshing(true);
    try {
      const isCurrent = () =>
        networkRef.current.chainId === expected.chainId &&
        accountRef.current?.address?.toLowerCase() ===
          expected.address.toLowerCase();
      await applyBalance(expected, isCurrent);
      if (!networkRef.current.custom) {
        await applyTokens(expected, isCurrent);
      }
      dispatch(refreshEvmPending());
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={styles.home}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      <Text
        style={[
          styles.valueTitle,
          {
            color: colors.secondaryText,
            fontSize: getFontSizeSmallDevices(
              width,
              body_primary_body_1.fontSize,
            ),
          },
        ]}>
        {translate('common.estimated_account_value')}
      </Text>
      <Text
        style={[
          styles.accountValue,
          {
            color: colors.secondaryText,
            fontSize: getFontSizeSmallDevices(width, 40),
          },
        ]}>
        {balanceUnavailable
          ? balanceLabel
          : `${balanceLabel} ${network.symbol}`}
      </Text>
      {balanceUpdatedAt ? (
        <Text style={[styles.updated, {color: colors.secondaryText}]}>
          {translate('evm.balance.updated', {
            updatedAt: moment(balanceUpdatedAt).fromNow(),
          })}
        </Text>
      ) : null}
      {network.custom ? (
        <Text style={[styles.coverage, {color: colors.secondaryText}]}>
          {translate('evm.network.custom.caption')}
        </Text>
      ) : null}

      {openPending.length > 0 && (
        <Pressable
          onPress={() => dispatch(refreshEvmPending())}
          style={styles.pendingBanner}>
          <Text style={[styles.section, {color: colors.primaryText}]}>
            {translate('evm.pending.title')}
          </Text>
          {openPending.map((item) => (
            <Text key={item.id} style={textColor}>
              {statusLabel(item)} · nonce {item.nonce}
                {item.valueWei
                ? ` · ${formatEvmNativeBalance(
                    BigInt(item.valueWei),
                    network.decimals,
                  )} ${network.symbol}`
                : ''}
            </Text>
          ))}
          <Text style={styles.pendingAction}>
            {translate('evm.pending.reconcile')}
          </Text>
        </Pressable>
      )}

      <View style={[getCardStyle(theme).borderTopCard, styles.sheet]}>
        <View style={getCardStyle(theme).wrapperCardItem}>
          <View
            style={[
              styles.tokenContainer,
              {
                borderColor: colors.cardBorderColor,
                backgroundColor: colors.secondaryCardBgColor,
              },
            ]}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setNativeExpanded((open) => !open)}
              style={styles.tokenRow}>
              <View style={styles.tokenIdentity}>
                <View style={styles.tokenIcon}>
                  <Text style={styles.tokenIconText}>
                    {network.symbol.slice(0, 1)}
                  </Text>
                </View>
                <Text style={[styles.tokenSymbol, {color: colors.symbolText}]}>
                  {network.symbol}
                </Text>
              </View>
              <Text
                style={[
                  styles.tokenAmount,
                  {color: colors.totalDisplayTextAmount},
                ]}>
                {balanceUnavailable ? '—' : balanceLabel}
              </Text>
            </TouchableOpacity>
            {nativeExpanded && (
              <View>
                <Separator
                  drawLine
                  additionalLineStyle={[
                    styles.tokenLine,
                    {borderColor: colors.cardBorderColorContrast},
                  ]}
                />
                <View style={styles.tokenActions}>
                  <SquareButton
                    additionalButtonContainerStyle={
                      operationStyles.buttonContainer
                    }
                    additionalSquareButtonText={operationStyles.buttonText}
                    icon={
                      <Icon
                        theme={theme}
                        name={Icons.TRANSFER}
                        additionalContainerStyle={
                          operationStyles.buttonMarginRight
                        }
                        {...operationStyles.icon}
                        color={PRIMARY_RED_COLOR}
                      />
                    }
                    primaryLabel={translate('evm.send.title')}
                    onPress={() => setPanel('send')}
                  />
                  <SquareButton
                    additionalButtonContainerStyle={
                      operationStyles.buttonContainer
                    }
                    additionalSquareButtonText={operationStyles.buttonText}
                    icon={
                      <View style={styles.receiveIcon}>
                        <Icon
                          theme={theme}
                          name={Icons.ARROW_UP}
                          additionalContainerStyle={
                            operationStyles.buttonMarginRight
                          }
                          {...operationStyles.icon}
                          color={PRIMARY_RED_COLOR}
                        />
                      </View>
                    }
                    primaryLabel={translate('evm.receive.title')}
                    onPress={() => setPanel('receive')}
                  />
                </View>
              </View>
            )}
          </View>
          {!network.custom && (
            <View style={styles.tokenList}>
              {tokenStatus === 'cached' ? (
                <Text style={[styles.tokenNote, textColor]}>
                  {translate('evm.tokens.cache_warning')}
                </Text>
              ) : null}
              {tokens?.map((token) => (
                <View
                  key={token.contractAddress}
                  style={[
                    styles.tokenContainer,
                    {
                      borderColor: colors.cardBorderColor,
                      backgroundColor: colors.secondaryCardBgColor,
                    },
                  ]}>
                  <View style={styles.tokenRow}>
                    <View style={styles.tokenIdentity}>
                      <View style={styles.tokenIcon}>
                        <Text style={styles.tokenIconText}>
                          {token.symbol.slice(0, 1)}
                        </Text>
                      </View>
                      <Text
                        style={[styles.tokenSymbol, {color: colors.symbolText}]}>
                        {token.symbol}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.tokenAmount,
                        {color: colors.totalDisplayTextAmount},
                      ]}>
                      {token.display}
                    </Text>
                  </View>
                </View>
              ))}
              {tokenStatus === 'loading' && !tokens ? (
                <Text style={[styles.tokenNote, textColor]}>
                  {translate('evm.tokens.loading')}
                </Text>
              ) : null}
              {(tokenStatus === 'ready' || tokenStatus === 'cached') &&
              tokens?.length === 0 ? (
                <Text style={[styles.tokenNote, textColor]}>
                  {translate('evm.tokens.empty')}
                </Text>
              ) : null}
              {tokenStatus === 'unavailable' ? (
                <Text style={[styles.tokenNote, textColor]}>
                  {translate('evm.tokens.error')}
                </Text>
              ) : null}
              {tokensUpdatedAt &&
              (tokenStatus === 'ready' || tokenStatus === 'cached') ? (
                <Text style={[styles.tokenNote, textColor]}>
                  {translate('evm.balance.updated', {
                    updatedAt: moment(tokensUpdatedAt).fromNow(),
                  })}
                </Text>
              ) : null}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  home: {flexGrow: 1},
  sheet: {flexGrow: 1},
  box: {gap: 12, paddingHorizontal: MARGIN_PADDING, paddingBottom: 24},
  section: {fontSize: 16, fontWeight: '600'},
  valueTitle: {
    ...body_primary_body_1,
    opacity: 0.6,
    textAlign: 'center',
    fontSize: 15,
  },
  accountValue: {
    ...headerH2Primary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  updated: {
    ...body_primary_body_2,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 12,
  },
  coverage: {
    ...body_primary_body_2,
    textAlign: 'center',
    marginHorizontal: MARGIN_PADDING,
    marginTop: -8,
    marginBottom: 16,
  },
  pendingBanner: {
    marginHorizontal: MARGIN_PADDING,
    marginBottom: 12,
    gap: 6,
  },
  pendingAction: {color: PRIMARY_RED_COLOR, fontWeight: '600'},
  tokenList: {width: '100%', gap: 8, marginTop: 8},
  tokenNote: {
    ...body_primary_body_2,
    marginHorizontal: 4,
  },
  tokenContainer: {
    borderWidth: 1,
    borderRadius: 20,
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tokenIdentity: {flexDirection: 'row', alignItems: 'center'},
  tokenIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY_RED_COLOR,
  },
  tokenIconText: {color: '#fff', fontSize: 13, fontWeight: '700'},
  tokenSymbol: {
    ...button_link_primary_medium,
    marginLeft: 6,
  },
  tokenAmount: {
    ...body_primary_body_2,
    textAlign: 'right',
  },
  tokenLine: {
    height: 1,
    marginTop: 10,
  },
  tokenActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  receiveIcon: {transform: [{rotate: '180deg'}]},
  manageRow: {gap: 8},
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
  },
});
