import {combineReducers} from 'redux';
import accountValueDisplay from './accountValueDisplay';
import accounts from './accounts';
import activeAccount from './activeAccount';
import activeEvm from './activeEvm';
import auth from './auth';
import browser from './browser';
import colors from './colors';
import conversions from './conversions';
import currencyPrices from './currencyPrices';
import delegations from './delegations';
import ecosystem from './ecosystem';
import evmAccounts from './evmAccounts';
import evmPending from './evmPending';
import floatingBar from './floatingBar';
import properties from './globalProperties';
import historyFilters from './historyFilters';
import hive_authentication_service from './hiveAuthenticationService';
import hiveUri from './hiveUri';
import lastAccount from './lastAccount';
import message from './message';
import navigation from './navigation';
import notifications from './notifications';
import phishingAccounts from './phishing';
import preferences from './preferences';
import recurrentTransfers from './recurrentTransfers';
import rpcSwitcher from './rpcSwitcher';
import settings from './settings';
import tokenHistory from './tokenHistory';
import tokens from './tokens';
import tokensFilters from './tokensFilters';
import tokensMarket from './tokensMarket';
import transactions from './transactions';
import userTokens from './userTokens';

export default combineReducers({
  auth,
  accounts,
  evmAccounts,
  activeEvm,
  evmPending,
  lastAccount,
  activeAccount,
  properties,
  currencyPrices,
  transactions,
  delegations,
  tokens,
  userTokens,
  tokensMarket,
  tokenHistory,
  phishingAccounts,
  conversions,
  settings,
  browser,
  preferences,
  hive_authentication_service,
  hiveUri,
  historyFilters,
  tokensFilters,
  message,
  floatingBar,
  rpcSwitcher,
  accountValueDisplay,
  ecosystem,
  colors,
  navigation,
  notifications,
  recurrentTransfers,
});
