export enum KeychainStorageKeyEnum {
  ACCOUNTS = 'accounts',
  /** Encrypted EVM seed/imported sources; same master key as Hive accounts. */
  EVM_ACCOUNTS = 'evm_accounts',
  /** Durable native EVM send journal (public metadata only). */
  EVM_PENDING_TXS = 'evm_pending_txs',
  /** Last selected EVM address (lowercase). */
  EVM_ACTIVE_ADDRESS = 'evm_active_address',
  /** Last selected EVM network chain id. Survives a switch back to Hive. */
  EVM_ACTIVE_NETWORK = 'evm_active_network',
  /** Last successful Light Node EVM catalog. */
  EVM_NETWORK_CATALOG = 'evm_network_catalog',
  /** Last working RPC URL per EVM chain id. */
  EVM_ACTIVE_RPCS = 'evm_active_rpcs',
  /** Extra RPC URLs the user added for an EVM chain id. */
  EVM_CUSTOM_RPCS = 'evm_custom_rpcs',
  /** When false, reads stay on the selected RPC instead of failing over. */
  EVM_RPC_AUTO = 'evm_rpc_auto',
  /** User-added EVM networks. Catalog ids win when both exist. */
  EVM_CUSTOM_NETWORKS = 'evm_custom_networks',
  /** Enabled EVM chains, in the order the user added them. */
  EVM_SETUP_CHAINS = 'evm_setup_chains',
  /** Light Node registration queue for enabled public chains. */
  EVM_LIGHT_NODE_REGISTRATION = 'evm_light_node_registration',
  /** Last successful native balance per EVM address and chain id. */
  EVM_NATIVE_BALANCES = 'evm_native_balances',
  /** Last successful ERC-20 discovery per EVM address and chain id. */
  EVM_DISCOVERED_TOKENS = 'evm_discovered_tokens',
  /** Combined Hive + EVM account selector display order. */
  ACCOUNT_SELECTOR_DISPLAY_ORDER = 'account_selector_display_order',
  /** One-shot EVM home panel intent from the account selector. */
  EVM_UI_INTENT = 'evm_ui_intent',
  RPC_LIST = 'rpc',
  CURRENT_RPC = 'current_rpc',
  ACTIVE_ACCOUNT_NAME = 'active_account_name',
  FAVORITE_USERS = 'transfer_to',
  KEYCHAINIFY_ENABLED = 'keychainify_enabled',
  CLAIM_REWARDS = 'claimRewards',
  CLAIM_ACCOUNTS = 'claimAccounts',
  CLAIM_SAVINGS = 'claimSavings',
  AUTOLOCK = 'autolock',
  NO_CONFIRM = 'no_confirm',
  WALLET_HISTORY_FILTERS = 'walletHistoryFilters',
  HIDDEN_TOKENS = 'hiddenTokens',
  LOCAL_STORAGE_VERSION = 'LOCAL_STORAGE_VERSION',
  __MK = '__MK',
  __REQUEST_HANDLER = '__REQUEST_HANDLER',
  SWITCH_RPC_AUTO = 'switchRpcAuto',
  HIDE_SUGGESTION_PROXY = 'HIDE_SUGGESTION_PROXY',
  LAST_VERSION_UPDATE = 'LAST_VERSION_UPDATE',
  HIVE_ENGINE_CUSTOM_RPC_LIST = 'HIVE_ENGINE_CUSTOM_RPC_LIST',
  HIVE_ENGINE_CUSTOM_ACCOUNT_HISTORY_API = 'HIVE_ENGINE_CUSTOM_ACCOUNT_HISTORY_API',
  HIVE_ENGINE_ACTIVE_CONFIG = 'HIVE_ENGINE_ACTIVE_CONFIG',
  ANALYTICS_SETTINGS = 'ANALYTICS_SETTINGS',
  GA_CLIENT_ID = 'GA_CLIENT_ID',
  ANALYTICS_FIRST_ACCOUNT_EVENT_SENT = 'ANALYTICS_FIRST_ACCOUNT_EVENT_SENT',
  PROPOSAL_NOTIFIED = 'PROPOSAL_NOTIFIED2026',
  ACTIVE_CHAIN = 'ACTIVE_CHAIN',
  ACTIVE_THEME = 'ACTIVE_THEME',
  CUSTOM_RPC_LIST = 'CUSTOM_RPC_LIST',
  WITNESS_LAST_SIGNING_KEY = 'WITNESS_LAST_SIGNING_KEY',
  SWAP_LAST_USED_TOKENS = 'SWAP_LAST_USED_TOKENS',
  SKIP_TUTORIAL = 'SKIP_TUTORIAL',
  MULTISIG_CONFIG = 'MULTISIG_CONFIG',
  LAST_VESTING_ROUTES = 'LAST_VESTING_ROUTES',
  NO_KEY_CHECK = 'NO_KEY_CHECK',
  HE_AUTO_STAKE = 'HE_AUTO_STAKE',
  LAYER_TWO_AUTO_STAKE_TOKENS = 'LAYER_TWO_AUTO_STAKE_TOKENS',
  HIVEAUTH_NONCE_STORAGE_KEY = 'HIVEAUTH_NONCE_STORAGE_KEY',
  BROWSER_TUTORIAL_SHOWN = 'BROWSER_TUTORIAL_SHOWN_2',
  SWITCH_HE_RPC_AUTO = 'SWITCH_HE_RPC_AUTO',
  ACCOUNT_STORAGE_VERSION = 'ACCOUNT_STORAGE_VERSION',
  SECURE_MK = 'SECURE_MK',
  IS_BIOMETRICS_LOGIN_ENABLED = 'IS_BIOMETRICS_LOGIN_ENABLED',
  UNLOCK_FAIL_COUNT = 'UNLOCK_FAIL_COUNT',
  UNLOCK_LOCK_UNTIL = 'UNLOCK_LOCK_UNTIL',
  LOCKOUT_DATA = 'LOCKOUT_DATA',
  LOCKOUT_MIGRATION_COMPLETE = 'LOCKOUT_MIGRATION_COMPLETE',
  IS_BIOMETRICS_LOGIN_REFUSED = 'IS_BIOMETRICS_LOGIN_REFUSED',
  PIN_SALT = 'PIN_SALT',
  PIN_HASH = 'PIN_HASH',
  MASTER_KEY = 'MASTER_KEY',
  LANGUAGE = 'LANGUAGE',
  INSTALL_TIME_MS = 'INSTALL_TIME_MS',
  RATING_PROMPT_DONE = 'RATING_PROMPT_DONE',
}
