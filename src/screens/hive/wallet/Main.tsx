import {useDrawerStatus} from '@react-navigation/drawer';
import {useFocusEffect} from '@react-navigation/native';
import {
  setIsDrawerOpen,
  setisLoadingScreen,
  showFloatingBar,
} from 'actions/floatingBar';
import {
  fetchPhishingAccounts,
  loadAccount,
  loadPrices,
  loadProperties,
} from 'actions/hive';
import {loadTokens, loadTokensMarket} from 'actions/index';
import {updateNavigationActiveScreen} from 'actions/navigation';
import HiveEngineLogo from 'assets/images/hive/hive-engine.svg';
import EvmNetworkSelector from 'components/evm/EvmNetworkSelector';
import EvmWalletHome from 'components/evm/EvmWalletHome';
import CustomSearchBar from 'components/form/CustomSearchBar';
import MultichainAccountSelector from 'components/form/MultichainAccountSelector';
import AccountValue from 'components/hive/AccountValue';
import CurrencyToken from 'components/hive/CurrencyToken';
import EngineTokenDisplay from 'components/hive/EngineTokenDisplay';
import Icon from 'components/hive/Icon';
import Notifications from 'components/hive/notifications/Notifications';
import PercentageDisplay from 'components/hive/PercentageDisplay';
import StatusIndicator from 'components/hive_authentication_service/StatusIndicator';
import Claim from 'components/operations/ClaimRewards';
import RatingPrompt from 'components/popups/rating/RatingPrompt';
import {TutorialPopup} from 'components/popups/tutorial/Tutorial';
import {VestingRoutesPopup} from 'components/popups/vesting-routes/VestingRoutes';
import {AccountVestingRoutesDifferences} from 'components/popups/vesting-routes/vestingRoutes.interface';
import WhatsNew from 'components/popups/whats-new/WhatsNew';
import WidgetConfiguration from 'components/popups/widget-configuration/WidgetConfiguration';
import WrongKeyPopup from 'components/popups/wrong-key/WrongKeyPopup';
import DrawerButton from 'components/ui/DrawerButton';
import Loader from 'components/ui/Loader';
import RpcErrorBanner from 'components/ui/RpcErrorBanner';
import Separator from 'components/ui/Separator';
import WalletPage from 'components/ui/WalletPage';
import {useBackButtonNavigation} from 'hooks/useBackButtonNavigate';
import useLockedPortrait from 'hooks/useLockedPortrait';
import {WalletNavigation} from 'navigators/MainDrawer.types';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AppState,
  AppStateStatus,
  FlatList,
  NativeEventEmitter,
  NativeModules,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {EdgeInsets, useSafeAreaInsets} from 'react-native-safe-area-context';
import {ConnectedProps, connect} from 'react-redux';
import {Chain, useChainContext} from 'src/context/multichain.context';
import {Theme, useThemeContext} from 'src/context/theme.context';
import {BottomBarLink} from 'src/enums/bottomBarLink.enum';
import {Icons} from 'src/enums/icons.enum';
import {Dimensions} from 'src/interfaces/common.interface';
import {TokenBalance} from 'src/interfaces/tokens.interface';
import {getCardStyle} from 'src/styles/card';
import {
  BACKGROUNDITEMDARKISH,
  DARKBLUELIGHTER,
  DARKER_RED_COLOR,
  NEUTRAL_WHITE_COLOR,
  OVERLAYICONBGCOLOR,
  getColors,
} from 'src/styles/colors';
import {TOP_CONTAINER_SEPARATION} from 'src/styles/spacing';
import {
  SMALLEST_SCREEN_WIDTH_SUPPORTED,
  button_link_primary_medium,
} from 'src/styles/typography';
import {RootState} from 'store';
import {getVP, getVotingDollarsPerAccount} from 'utils/hive.utils';
import {restartHASSockets} from 'utils/hiveAuthenticationService';
import {getHiddenTokens, getHiveEngineTokenValue} from 'utils/hiveEngine.utils';
import {getCurrency} from 'utils/hiveLibs.utils';
import {translate} from 'utils/localize';
import {navigate} from 'utils/navigation.utils';
import {VestingRoutesUtils} from 'utils/vestingRoutes.utils';
import {WidgetUtils} from 'utils/widget.utils';

const Main = ({
  loadAccount,
  loadProperties,
  loadPrices,
  fetchPhishingAccounts,
  user,
  properties,
  accounts,
  lastAccount,
  navigation,
  hive_authentication_service,
  prices,
  loadTokens,
  loadTokensMarket,
  showFloatingBar,
  setIsDrawerOpen,
  setisLoadingScreen,
  tokens,
  userTokens,
  tokensMarket,
  updateNavigationState,
  rpc,
  hiveEngineRpcError,
}: PropsFromRedux & {navigation: WalletNavigation}) => {
  const {chain} = useChainContext();
  const {theme} = useThemeContext();
  const {width, height} = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () => getDimensionedStyles({width, height}, theme, insets),
    [width, height, theme, insets],
  );
  const [loadingUserAndGlobals, setLoadingUserAndGlobals] = useState(true);
  const sectionListRef = useRef<FlatList<TokenBalance>>(null);
  const [toggled, setToggled] = useState<number>(null);
  const [orderedUserTokenBalanceList, setOrderedUserTokenBalanceList] =
    useState<TokenBalance[]>([]);
  const [filteredUserTokenBalanceList, setFilteredUserTokenBalanceList] =
    useState<TokenBalance[]>([]);
  const [hiddenTokens, setHiddenTokens] = useState<string[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [lastScrollYValue, setLastScrollYValue] = useState(0);
  const [isHiveEngineLoading, setIsHiveEngineLoading] = useState(true);
  const mainScrollRef = useRef<FlatList<TokenBalance>>(null);

  const [eventReceived, setEventReceived] = useState(null);
  const [showWidgetConfiguration, setShowWidgetConfiguration] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [vestingRoutesDifferences, setVestingRoutesDifferences] = useState<
    AccountVestingRoutesDifferences[] | undefined
  >();

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    updateUserWallet(user.name);
  }, [user.name]);

  useEffect(() => {
    if (Platform.OS === 'ios') return;
    const eventEmitter = new NativeEventEmitter(NativeModules.WidgetBridge);
    let eventListener = eventEmitter.addListener('command_event', (event) => {
      if (event && Object.values(event).length >= 1) {
        setEventReceived(event);
      }
    });
    // Fallback: read any pending command persisted by the widget
    const readPending = async () => {
      try {
        if (NativeModules.WidgetBridge?.readAndClearPendingCommand) {
          const pending =
            await NativeModules.WidgetBridge.readAndClearPendingCommand();
          if (pending && Object.values(pending).length >= 1) {
            setEventReceived(pending);
          }
        }
      } catch (e) {
        console.log('readAndClearPendingCommand error', e);
      }
    };
    readPending();
    if (eventReceived) {
      if (eventReceived.currency) {
        const {currency: command} = eventReceived;
        if (command === 'update_values_currency_list') {
          WidgetUtils.sendWidgetData('currency_list');
        }
      } else if (eventReceived.navigateTo) {
        //IF implementation needed in the future
        const {navigateTo: route} = eventReceived;
        navigation.navigate(route);
      } else if (eventReceived.configureWidgets) {
        const {configureWidgets} = eventReceived;
        setShowWidgetConfiguration(Boolean(configureWidgets));
      }
    }
    return () => {
      eventListener.remove();
    };
  }, [eventReceived]);

  useEffect(() => {
    // Stop the page refreshing after all is fetched
    if (!userTokens.loading && user.account?.active) {
      setRefreshing(false);
    }
  }, [user, userTokens.loading]);

  useEffect(() => {
    loadTokens();
    loadTokensMarket();
  }, [loadTokens, loadTokensMarket]);

  useEffect(() => {
    if (!userTokens.loading) {
      let list = userTokens.list.sort((a, b) => {
        return (
          getHiveEngineTokenValue(b, tokensMarket) -
          getHiveEngineTokenValue(a, tokensMarket)
        );
      });
      const filtered = list.filter(
        (userToken) => !hiddenTokens.includes(userToken.symbol),
      );
      setFilteredUserTokenBalanceList(filtered);
      setOrderedUserTokenBalanceList(list);
      // If token metadata or market data is missing (likely after a failed RPC),
      // try reloading them once data loads.
      if (filtered.length > 0 && (!tokens?.length || !tokensMarket?.length)) {
        loadTokens();
        loadTokensMarket();
      }
      setIsHiveEngineLoading(false);
    } else {
      setFilteredUserTokenBalanceList([]);
      setIsHiveEngineLoading(true);
    }
  }, [
    userTokens.loading,
    userTokens.list,
    hiddenTokens,
    tokensMarket,
    loadTokens,
    loadTokensMarket,
  ]);

  useEffect(() => {
    if (
      properties.globals &&
      Object.keys(properties.globals).length > 0 &&
      user.account?.name
    ) {
      setLoadingUserAndGlobals(false);
      setisLoadingScreen(false);
      initCheckVestingRoutes();
      loadHiddenTokens();
    }
  }, [properties, user.account?.name]);

  useEffect(() => {
    const filtered = orderedUserTokenBalanceList.filter(
      (token) =>
        token.balance.toLowerCase().includes(searchValue.toLowerCase()) ||
        token.symbol.toLowerCase().includes(searchValue.toLowerCase()),
    );
    setFilteredUserTokenBalanceList(
      filtered.filter(
        (filteredToken) => !hiddenTokens.includes(filteredToken.symbol),
      ),
    );
  }, [searchValue]);

  const updateUserWallet = (lastAccount: string | undefined) => {
    if (
      !accounts.length ||
      !loadAccount ||
      !loadProperties ||
      !loadPrices ||
      !fetchPhishingAccounts
    )
      return;
    loadAccount(lastAccount || accounts[0].name);
    loadProperties();
    loadPrices();
    fetchPhishingAccounts();
  };

  useEffect(() => {
    updateUserWallet(lastAccount);
  }, [
    loadAccount,
    accounts.length,
    loadProperties,
    loadPrices,
    fetchPhishingAccounts,
    lastAccount,
    rpc.uri,
  ]);

  useBackButtonNavigation('Wallet', true);
  useLockedPortrait(navigation);

  const appState = useRef(AppState.currentState);

  const isDrawerOpen: boolean = useDrawerStatus() == 'open';

  useEffect(() => {
    setIsDrawerOpen(isDrawerOpen);
  }, [isDrawerOpen]);

  useFocusEffect(
    useCallback(() => {
      updateNavigationState(BottomBarLink.Wallet);
      const handler = (nextAppState: AppStateStatus) => {
        if (
          appState.current.match(/inactive|background/) &&
          nextAppState === 'active'
        ) {
          if (
            hive_authentication_service.instances.length &&
            !hive_authentication_service.instances.filter(
              (e) => e.init && e.connected,
            ).length
          ) {
            restartHASSockets();
          }
          // Also check for any pending widget command when app becomes active
          try {
            if (
              Platform.OS === 'android' &&
              NativeModules.WidgetBridge?.readAndClearPendingCommand
            ) {
              NativeModules.WidgetBridge.readAndClearPendingCommand().then(
                (pending: any) => {
                  if (pending && Object.values(pending).length >= 1) {
                    setEventReceived(pending);
                  }
                },
              );
            }
          } catch (e) {}
        }

        appState.current = nextAppState;
      };
      const state = AppState.addEventListener('change', handler);
      return () => {
        state.remove();
      };
    }, [hive_authentication_service.instances]),
  );

  const initCheckVestingRoutes = async () => {
    const tempVestingRoutesDifferences =
      await VestingRoutesUtils.getChangedVestingRoutes(accounts);
    setVestingRoutesDifferences(tempVestingRoutesDifferences);
  };

  const loadHiddenTokens = async () => {
    try {
      const customHiddenTokens = await getHiddenTokens();
      setHiddenTokens(customHiddenTokens[user.name] ?? []);
    } catch (error) {
      console.log('Error reading hiddenTokens');
    }
  };
  const onHandleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    showFloatingBar(
      event.nativeEvent.contentOffset.y <= 0 ||
        event.nativeEvent.contentOffset.y < lastScrollYValue,
    );
    setLastScrollYValue(event.nativeEvent.contentOffset.y);
  };

  const handleClickSettings = useCallback(() => {
    navigate('TokenSettings');
  }, []);

  const handleClickToView = useCallback(
    (index: number, sectionIndex: 0 | 1) => {
      if (sectionListRef && sectionListRef.current) {
        (sectionListRef as any).current.scrollToLocation({
          animated: true,
          itemIndex: index,
          sectionIndex: sectionIndex,
          viewPosition: 1,
        });
      }
    },
    [],
  );

  const renderEngineTokenDisplay = ({
    item,
    index,
  }: {
    item: TokenBalance;
    index: number;
  }) => {
    const handleSetToggle = () => {
      if (toggled === item._id) setToggled(null);
      else setToggled(item._id);
      handleClickToView(index, 1);
    };
    return (
      <EngineTokenDisplay
        key={`engine-token-${item._id}`}
        addBackground
        token={item}
        tokensList={tokens}
        market={tokensMarket}
        toggled={toggled === item._id}
        setToggle={handleSetToggle}
      />
    );
  };

  if (chain === Chain.EVM) {
    return (
      <WalletPage>
        <View style={styles.evmPage}>
          <Separator height={TOP_CONTAINER_SEPARATION} />
          <View style={[styles.headerMenu]}>
            <DrawerButton navigation={navigation as any} theme={theme} />
            <View style={[styles.innerHeader]}>
              <EvmNetworkSelector />
              <View style={styles.marginRight}>
                <MultichainAccountSelector
                  dropdownIconScaledSize={styles.smallIcon}
                  additionalDropdowContainerStyle={styles.userdropdown}
                  additionalMainContainerDropdown={styles.dropdownContainer}
                  additionalOverlayStyle={styles.dropdownOverlay}
                  additionalListExpandedContainerStyle={
                    styles.dropdownExpandedContainer
                  }
                />
              </View>
            </View>
          </View>
          <Separator />
          <EvmWalletHome />
        </View>
      </WalletPage>
    );
  }

  return (
    <WalletPage
      additionalBgSvgImageStyle={
        !loadingUserAndGlobals && rpc && rpc.uri !== 'NULL'
          ? {top: '15%'}
          : undefined
      }>
      <>
        {!loadingUserAndGlobals && rpc && rpc.uri !== 'NULL' ? (
          <View>
            <Separator height={TOP_CONTAINER_SEPARATION} />
            <View style={[styles.headerMenu]}>
              <DrawerButton navigation={navigation as any} theme={theme} />
              <View style={[styles.innerHeader]}>
                <StatusIndicator theme={theme} />
                <Notifications />
                <Claim theme={theme} />
                <View style={styles.marginRight}>
                  <MultichainAccountSelector
                    dropdownIconScaledSize={styles.smallIcon}
                    additionalDropdowContainerStyle={styles.userdropdown}
                    additionalMainContainerDropdown={styles.dropdownContainer}
                    additionalOverlayStyle={styles.dropdownOverlay}
                    additionalListExpandedContainerStyle={
                      styles.dropdownExpandedContainer
                    }
                  />
                </View>
              </View>
            </View>
            <Separator />
            <View
              style={{
                borderRadius: 20,
                overflow: 'hidden',
                height: '100%',
              }}>
              <FlatList
                style={{
                  flexGrow: 1,
                }}
                ref={mainScrollRef}
                initialNumToRender={10}
                maxToRenderPerBatch={10}
                windowSize={10}
                data={filteredUserTokenBalanceList}
                keyExtractor={(item) => item._id.toString()}
                onScroll={onHandleScroll}
                scrollEventThrottle={50}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                  />
                }
                renderItem={renderEngineTokenDisplay}
                ListHeaderComponent={
                  <View>
                    <View style={styles.rowWrapper}>
                      <PercentageDisplay
                        name={translate('wallet.vp')}
                        percent={getVP(user.account) || 100}
                        IconBgcolor={OVERLAYICONBGCOLOR}
                        theme={theme}
                        iconName={Icons.VOTING_MANA}
                        bgColor={BACKGROUNDITEMDARKISH}
                        secondary={`$${
                          getVotingDollarsPerAccount(
                            100,
                            properties,
                            user.account,
                          ) || '0'
                        }`}
                      />
                      <PercentageDisplay
                        iconName={Icons.RC}
                        bgColor={DARKER_RED_COLOR}
                        name={translate('wallet.rc')}
                        percent={user.rc.percentage || 100}
                        IconBgcolor={OVERLAYICONBGCOLOR}
                        theme={theme}
                      />
                    </View>
                    <Separator />
                    <AccountValue
                      account={user.account}
                      prices={prices}
                      properties={properties}
                      theme={theme}
                      title={translate('common.estimated_account_value')}
                    />
                    <Separator />
                    <View style={getCardStyle(theme).borderTopCard}>
                      <View>
                        {[
                          {currency: getCurrency('HIVE')},
                          {currency: getCurrency('HBD')},
                          {currency: getCurrency('HP')},
                        ].map((item, index) => (
                          <CurrencyToken
                            key={`${item.currency}`}
                            theme={theme}
                            currencyName={item.currency as any}
                            itemIndex={index}
                            onPress={handleClickToView.bind(null, index, 0)}
                          />
                        ))}
                      </View>
                      <View style={[getCardStyle(theme).wrapperCardItem]}>
                        <View
                          style={[
                            styles.flexRow,
                            isSearchOpen ? styles.paddingVertical : undefined,
                          ]}>
                          <HiveEngineLogo height={23} width={23} />
                          <View style={styles.separatorContainer} />
                          {isSearchOpen ? (
                            <CustomSearchBar
                              theme={theme}
                              value={searchValue}
                              onChangeText={(text) => {
                                setSearchValue(text);
                              }}
                              additionalContainerStyle={[
                                styles.searchContainer,
                                isSearchOpen ? styles.borderLight : undefined,
                              ]}
                              rightIcon={
                                <Icon
                                  name={Icons.SEARCH}
                                  theme={theme}
                                  width={18}
                                  height={18}
                                  onPress={() => {
                                    setSearchValue('');
                                    setIsSearchOpen(false);
                                  }}
                                />
                              }
                            />
                          ) : (
                            <React.Fragment>
                              <Icon
                                name={Icons.SEARCH}
                                theme={theme}
                                additionalContainerStyle={styles.search}
                                onPress={() => {
                                  setIsSearchOpen(true);
                                }}
                                width={18}
                                height={18}
                              />
                              <Icon
                                name={Icons.SETTINGS_WHEEL}
                                theme={theme}
                                onPress={handleClickSettings}
                              />
                            </React.Fragment>
                          )}
                        </View>
                        {hiveEngineRpcError && (
                          <RpcErrorBanner
                            errorMessageKey={hiveEngineRpcError}
                          />
                        )}
                      </View>
                    </View>
                  </View>
                }
                ListEmptyComponent={
                  <View>
                    {isHiveEngineLoading ? (
                      <View style={styles.extraContainerMiniLoader}>
                        <Loader size={'small'} animating />
                      </View>
                    ) : !hiveEngineRpcError &&
                      !userTokens.loading &&
                      filteredUserTokenBalanceList.length === 0 &&
                      orderedUserTokenBalanceList.length === 0 ? (
                      <View style={styles.extraContainerMiniLoader}>
                        <Text style={styles.no_tokens}>
                          {translate('wallet.no_tokens')}
                        </Text>
                      </View>
                    ) : !hiveEngineRpcError &&
                      !userTokens.loading &&
                      orderedUserTokenBalanceList.length > 0 &&
                      filteredUserTokenBalanceList.length === 0 ? (
                      <View style={styles.extraContainerMiniLoader}>
                        <Text style={styles.no_tokens}>
                          {translate('wallet.no_tokens_filter')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                }
                ListFooterComponent={
                  <View style={[getCardStyle(theme).filledWrapper]} />
                }
              />
            </View>
            <WhatsNew navigation={navigation} />
            <RatingPrompt navigation={navigation} />
            <WidgetConfiguration
              show={showWidgetConfiguration}
              setShow={setShowWidgetConfiguration}
            />
            <TutorialPopup navigation={navigation} />
            <VestingRoutesPopup
              vestingRoutesDifferences={vestingRoutesDifferences}
              setVestingRoutesDifferences={setVestingRoutesDifferences}
              navigation={navigation}
            />
            <WrongKeyPopup />
          </View>
        ) : (
          <Loader animatedLogo />
        )}
      </>
    </WalletPage>
  );
};

const getDimensionedStyles = (
  {width, height}: Dimensions,
  theme: Theme,
  insets: EdgeInsets,
) =>
  StyleSheet.create({
    paddingVertical: {paddingVertical: 10},
    flexRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 4,
      paddingVertical: 8,
    },
    rowWrapper: {
      display: 'flex',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: width * 0.05,
    },
    avatar: {width: 25, height: 25, borderRadius: 50},
    headerMenu: {
      flexDirection: 'row',
      width: '100%',
      justifyContent: 'space-between',
      alignItems: 'center',
      alignContent: 'center',
      alignSelf: 'center',
      zIndex: 20,
    },
    innerHeader: {
      flexDirection: 'row',
      height: 50,
      alignItems: 'center',
    },
    dropdownContainer: {
      width: width <= SMALLEST_SCREEN_WIDTH_SUPPORTED ? 150 : 180,
      alignSelf: 'flex-end',
    },
    marginRight: {
      marginRight: width * 0.05,
    },
    search: {
      marginRight: 10,
    },
    separatorContainer: {
      borderWidth: 1,
      borderColor: getColors(theme).cardBorderColor,
      height: 1,
      backgroundColor: getColors(theme).separatorBgColor,
      marginHorizontal: 10,
      width: '75%',
      flexShrink: 1,
    },
    borderLight: {
      borderColor: getColors(theme).cardBorderColor,
      borderWidth: 1,
    },
    searchContainer: {
      position: 'absolute',
      right: 0,
      zIndex: 10,
      height: 45,
    },
    extraContainerMiniLoader: {
      backgroundColor: getColors(theme).secondaryCardBgColor,
      height: 150,
      paddingTop: 30,
      zIndex: 11,
    },
    no_tokens: {
      color: getColors(theme).secondaryText,
      textAlign: 'center',
      ...button_link_primary_medium,
    },
    filledWrapper: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    dropdownOverlay: {
      paddingHorizontal: 0,
      paddingRight: width * 0.05,
    },
    smallIcon: {width: 10, height: 10},
    dropdownExpandedContainer: {
      alignSelf: 'flex-end',
      width: '65%',
    },
    userdropdown: {
      backgroundColor: '#ffffff00',
      borderWidth: 1,
      borderColor:
        theme === Theme.LIGHT ? NEUTRAL_WHITE_COLOR : DARKBLUELIGHTER,
      borderRadius: 11,
      paddingHorizontal: 6,
    },
    evmPage: {
      flex: 1,
    },
  });

const connector = connect(
  (state: RootState) => {
    return {
      user: state.activeAccount,
      properties: state.properties,
      accounts: state.accounts,
      lastAccount: state.lastAccount.name,
      hive_authentication_service: state.hive_authentication_service,
      prices: state.currencyPrices,
      tokens: state.tokens,
      userTokens: state.userTokens,
      tokensMarket: state.tokensMarket,
      rpc: state.settings.rpc,
      hiveEngineRpcError: state.settings.hiveEngineRpcError,
    };
  },
  {
    loadAccount,
    loadProperties,
    loadPrices,
    fetchPhishingAccounts,
    loadTokens,
    loadTokensMarket,
    showFloatingBar,
    setIsDrawerOpen,
    setisLoadingScreen,
    updateNavigationState: updateNavigationActiveScreen,
  },
);
type PropsFromRedux = ConnectedProps<typeof connector>;

export default connector(Main);
