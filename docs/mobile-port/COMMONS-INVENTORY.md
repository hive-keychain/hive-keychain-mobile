# Keychain Commons shared code inventory

Move the agreed existing cross-client rules and data contracts into `hive-keychain-commons` in M1, before mobile feature development. Extract them in small batches and verify each batch in the extension. The later mobile milestones consume those shared exports. The inventory covers the mobile port, native Android Portfolio, and the hosted site used by iOS. New contracts, such as the EVM account QR payload, are planned with their features. [Commons extraction milestone](README.md#m1-extract-and-validate-shared-code)

The source review uses extension `8f7ba09b0`, mobile `9f9b9a83`, and Commons `616f176`. Both application lockfiles resolve Commons `1.14.0`. [Extension resolution](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/package-lock.json#L12429) · [Mobile resolution](../../package-lock.json#L11527)

Select a candidate to see its exact TypeScript names, including private helpers used by the proposed extraction. Public Commons export names will be settled during implementation. [Source declaration index](#source-declaration-index)

## Proposed classifications for review

| Label | Meaning |
| --- | --- |
| **Extract** | Move the identified portable code into Commons in M1 and verify the extension continues to behave the same. |
| **Reuse** | Use an existing Commons export. The inventory lists these separately below. |
| **Reuse + Extract** | Use what Commons already provides and extract the missing portable rules in the same area. |
| **Decide first** | Settle an open choice that changes user-visible behavior before sharing that part. No current entry carries this label. |
| **New work** | Build a shared contract with its feature. |

The 42 rows are **feature areas**. For example, “Account identity” covers address normalization and comparison, while “Request validation” covers several validators and their input types. A row can point to part of a file or to several files. The declaration index names functions, interfaces, types, constants, and private helpers so a reviewer can find the original behavior. A name in the index is not a commitment to publish it as a Commons export.

Of the 42 rows, **37 are Extract**, **3 are Reuse + Extract**, and **2 are New work**. In a mixed row, use the existing Commons export and move only the remaining shared rule. The two new contracts are the EVM account QR payload and the separate custom network QR payload. The existing-code portion of all 40 other rows belongs in M1. A later milestone reference identifies the feature that will *use* the code. It does not postpone the extraction.

### How much extension code the inventory touches

| Scope at extension revision `8f7ba09b0` | Source files named in the index / total | Physical lines in those files / total | Share of lines |
| --- | ---: | ---: | ---: |
| Production TypeScript and JavaScript under `src/`, including JSX and TSX | 78 / 948 | 39,308 / 167,590 | 23.5% |
| Same scope with `.tsx` files excluded | 75 / 543 | 37,561 / 89,256 | 42.1% |

Each file counts once even when several rows cite it. The denominator covers tracked `.ts`, `.tsx`, `.js`, and `.jsx` files in the stated scope, excluding declaration files, tests, and mocks. Physical lines include comments and blank lines. These percentages describe the size of the **files reviewed**. Many also contain storage, UI, or network calls that stay in the extension. Measure the actual lines moved from the M1 changes.

## Reuse existing Commons exports

Commons already provides these helpers and contracts. The Hive rows also list the request and swap types. [Package entry point](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/index.ts#L1)

- Accounts and key validation. `AccountsUtils`. [accounts.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/accounts.utils.ts#L51) `isWif`. [crypto.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/crypto.utils.ts#L19) `getPublicKeyFromPrivateKeyString`. [keys.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/keys.utils.ts#L3)
- Amounts and valuations. `Asset` and `Price`. [assets.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/assets.utils.ts#L3) `FormatUtils`. [format.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/format.utils.ts#L177) `ExchangesUtils`. [exchanges.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/exchanges.utils.ts#L48)
- Transactions and warnings. `TransferWarning` and `TransferUtils`. [transfer.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/transfer.utils.ts#L5) `TransactionUtils`. [transaction.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/transaction.utils.ts#L56)
- History filters, escrow, and CSV export. `makeBitMaskFilter` and `HistoryFiltersUtils`. [history-filters.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/history-filters.utils.ts#L93) `EscrowHistoryUtils`. [escrow-history.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/escrow-history.utils.ts#L245) `ExportTransactionOperation` and `ExportTransactionsUtils`. [export-transactions.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/export-transactions.utils.ts#L9)
- Image URL helper. The module default exports `ImageUtils`. [images.utils.ts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/images.utils.ts#L9)

## Address identity and chain values

| Candidate | Proposed classification | Proposed shared code | Existing source |
| --- | --- | --- | --- |
| [Account identity](#account-identity) | **Extract** | Move `normalizeEvmAccounts`, `areEvmAccountsEqual`, and provider chain value comparison. Preserve lowercase address deduplication and order-sensitive equality so account-change events stay consistent. | [Provider values](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm-provider-value.utils.ts#L8) |
| [Address checks and display](#address-checks-and-display) | **Extract** | Move `EvmAddressUtils.isValidEvmAddress` and the small address display formatter where both screens use it. The current validator lowercases the input before checking it. Keep that behavior distinct from any checksum-sensitive validation used by a caller. | [Address validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-address.utils.ts#L3) · [Address display](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-format.utils.ts#L6) |
| [Chain ID conversions](#chain-id-conversions) | **Extract** | Extract the numeric chain ID comparisons and explicit hex and decimal conversions. Keep the provider’s string normalization, strict hex dapp requests, decimal or hex settings input, and decimal Light Node path handling as separate entry points with their own fixtures. | [Chain comparison](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-signature-binding.utils.ts#L33) · [Manual chain entry](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/pages/home/settings/evm-custom-chains/custom-evm-chain-form.component.tsx#L29) · [Light Node path](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-light-node.utils.ts#L29) |
| [Derivation paths](#derivation-paths) | **Extract** | Extract the software derivation base and index rules used by `deriveWallets` and `addAddressToSeed`. Inputs and outputs can be paths and indices. Preserve existing addresses and verify restored addresses against the extension. | [Derivation base](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L42) · [Derivation and discovery](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L365) · [Add derived address](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L457) |

## Wallet setup and accounts

| Candidate | Proposed classification | Proposed shared code | Existing source |
| --- | --- | --- | --- |
| [Software account derivation](#software-account-derivation) | **Extract** | Move seed and private-key validation, deterministic derivation, and mnemonic error mapping. Let each wallet supply secure randomness for seed creation. Check the 12- and 24-word paths in device release builds and compare derived addresses using fixed test entropy. Each wallet owns credential storage, authorization, and RPC discovery. | [Software derivation and validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L271) · [Seed and key import](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L330) · [Seed generation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L400) |
| [Public account models](#public-account-models) | **Extract** | Extract serializable fields for address, source, derivation path, label, order, and visibility from the extension’s public account model. Share the identity fields used by the selector. Each app owns its protected records and live signer objects. | [Public account model](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/wallet.interface.ts#L87) |
| [Account selector ordering](#account-selector-ordering) | **Extract** | Extract `buildDefaultDisplayOrder`, `mergeDisplayOrder`, reference keys, and stable sorting. Preserve existing ordering, append newly discovered entries, and drop removed references. Pass public account metadata into the shared functions. | [Account selector ordering](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/utils/account-selector-order.utils.ts#L111) |
| [Duplicate account rules](#duplicate-account-rules) | **Extract** | Extract the case-insensitive address comparison and skip rules from EVM file import. Match seed-derived and explicitly imported addresses. For QR import, keep the existing record and label and continue importing the rest. The extension’s encrypted file format and import authorization are separate from these rules. | [Stored account identity](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L591) · [Existing import merge](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L687) |
| [EVM account QR payload](#evm-account-qr-payload) | **New work (landed in local Commons)** | Shared versioned `keychain://add_evm_accounts=` payload, validation, Base64 codecs, and one-entry paging live in Commons. Mobile and the extension assemble secrets from local storage and authorize/persist on their hosts. Ordering stays local; duplicates are skipped on import. Device smokes remain open. | [Commons QR utils](../../../hive-keychain-commons/src/evm/evm-account-qr.utils.ts) · [Agreed account QR scope](README.md#account-import-and-qr-transfer) · [Mobile scanner](../../src/screens/hive/wallet/WalletQRScanner.tsx#L35) |

## Networks amounts and transactions

| Candidate | Proposed classification | Proposed shared code | Existing source |
| --- | --- | --- | --- |
| [Network metadata and RPC URLs](#network-metadata-and-rpc-urls) | **Extract** | Extract plain chain, currency, explorer, and RPC metadata fields when both apps use them. Move HTTPS and HTTP URL predicates. Reuse the same expected chain ID comparison with each app’s endpoint probe. Preserve the current difference between manual network settings and stricter dapp input. | [Chain types](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/interfaces/chains.interface.ts#L16) · [URL checks](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc-url.utils.ts#L1) · [RPC chain check](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc.utils.ts#L292) |
| Custom chain QR payload | **New work (landed in local Commons)** | Shared `keychain://add_evm_chain=` payload, validation, and Base64 codecs. The extension displays a saved custom chain. Mobile fills the review form and still checks the RPC chain ID before saving. | [Commons chain QR](../../../hive-keychain-commons/src/evm/evm-chain-qr.utils.ts) · [Agreed network QR scope](README.md#custom-network-qr-import) |
| [RPC errors and retries](#rpc-errors-and-retries) | **Extract** | Extract `isEvmRpcInfrastructureFailure` and normalized error information where callers share the same recovery rules. The caller owns provider creation, endpoint health, timeout, failover, and retry scheduling. | [RPC error classification](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc.utils.ts#L18) |
| [Exact amounts and units](#exact-amounts-and-units) | **Extract** | Move `getEvmTransferValueHex` and its exact decimal normalization. Use exact strings or `bigint` for transaction values. Keep helpers that round through `Number` scoped to their existing uses. Cover fractional units and values above the safe integer range with extension fixtures. | [Transfer value encoding](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/pages/home/transfer/evm-transfer.component.tsx#L105) · [Display conversion](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-format.utils.ts#L14) |
| [Fee calculations and warnings](#fee-calculations-and-warnings) | **Extract** | Move the existing legacy and EIP-1559 tier, buffer, fee-limit, and error-classification rules with the sampled data and chain policy as inputs. Compare estimated, displayed, and signed fees against extension fixtures, including large wei values. Review any change to rounding as a separate behavior change. Each app fetches estimates and renders the controls. | [Fee calculation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/gas-fee.utils.ts#L173) · [RPC fee tiers](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/rpc-gas-fee-estimator.utils.ts#L54) · [Gas price errors](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-gas-price-error.utils.ts#L21) |
| [Transaction and receipt data](#transaction-and-receipt-data) | **Extract** | Share transaction type selection, normalization of calldata and numeric fields, and serializable receipt and status shapes used by native sends and dapp requests. Share the pure encoding helpers when both callers use them. Preserve raw units across the app and provider bridge. | [Transaction data rules](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-transactions.utils.ts#L162) · [Receipt mapping](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-transaction-submission.module.ts#L207) |
| [Pending submissions and nonce handling](#pending-submissions-and-nonce-handling) | **Extract** | Extract the rules for matching sender, chain, and reserved nonce, comparing replacement calls, and classifying definitive versus ambiguous results. Use the same rules for native sends, dapp transactions, and swaps. Each wallet owns the durable journal, concurrency, signing authorization, and when to retry or reconcile. | [Submission checks](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-transaction-submission.module.ts#L174) · [Replacement and retry decisions](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-transaction-submission.module.ts#L286) |
| [Custom network QR payload](#custom-network-qr-payload) | **New work** | Define the shared custom-chain QR schema and codec in M5 after manual setup. Reuse chain ID and endpoint validation plus the existing manual review path. The extension displays the QR and mobile reviews and saves the scanned chain. | [Custom network QR workflow](README.md#custom-network-qr-import) |

## Dapp protocol and signing review

| Candidate | Proposed classification | Proposed shared code | Existing source |
| --- | --- | --- | --- |
| [Provider contracts](#provider-contracts) | **Extract** | Move the shared EVM method names, events, request arguments, permission names, method-to-permission lookups, error codes, and EIP-6963 metadata shapes. Use the shared address and chain helpers for outgoing values. Keep method availability explicit in each platform and keep request envelopes that carry browser or app-specific routing fields in their host. | [Method names](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-methods/evm-methods.list.ts#L3) · [Provider types and errors](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/evm-provider.interface.ts#L6) |
| [Request validation](#request-validation) | **Extract** | Move pure request ID, payload-size, method parameter, chain switch, and add-chain validation. Extract the pure token metadata checks from `watchAsset` when both hosts need them. Reuse known extension fixtures and check JSON byte counting in Hermes and the browser. | [EVM request validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/content-scripts/evm/evm-request-validation.ts#L60) · [Payload limits](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/request-payload.utils.ts#L20) · [Watch asset validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/utils/watch-asset.utils.ts#L25) |
| [Origin parsing and signature binding](#origin-parsing-and-signature-binding) | **Extract** | Move origin and hostname parsing from a supplied URL, Sign-In with Ethereum parsing, and chain, domain, and URI comparison. Callers supply the origin established by their transport and apply their request-lifetime and approval rules. | [URL origin parsing](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/browser-origin.utils.ts#L12) · [Sign-in binding checks](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-signature-binding.utils.ts#L164) |
| [ABI decoding and review data](#abi-decoding-and-review-data) | **Extract** | Extract the bundled ERC-20 and NFT ABI data, selector lookup, calldata decoding, and portable decoded field types. Return structured review facts. Each host owns translation, navigation, security lookups, and display of unknown calls. | [Bundled ABIs](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/reference-data/abi.data.ts) · [Calldata parser](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-transaction-parser.utils.ts#L1106) |
| [Spending and risk classification](#spending-and-risk-classification) | **Extract** | Extract `classifyDecodedCall` and `classifyTypedData` for ERC-20 allowances, NFT approvals and revocations, and Permit or Permit2. Move common risk reason and warning severity mapping with existing fixtures. Pass trusted facts and live allowance data in, and let each host render its own review. | [Spending and permit rules](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-spending-permission.utils.ts#L342) · [Risk reasons](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-security-reason.utils.ts#L92) |
| [Software signing compatibility](#software-signing-compatibility) | **Extract** | Extract portable software-signing input preparation, including `getTypedDataMessage`. Keep key lookup, authorization, signer invocation, and broadcast inside the wallet. Verify UTF-8 and hex messages, typed-data versions, and signed transaction bytes against extension vectors on both platforms. | [Software personal signing](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-signer.utils.ts#L108) · [Typed-data signing](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-signer.utils.ts#L148) |
| [Batched and legacy requests](#batched-and-legacy-requests) | **Extract** | Move the existing EIP-5792 payload types, sequential-call validators, receipt/status shapes, and legacy JSON-RPC response mappers. Each provider advertises its supported capabilities and owns request ordering, transport, and approvals. Exercise method availability in mobile dapp integration. | [EIP-5792 types](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/evm-call-batch.interface.ts#L13) · [Batch validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-call-batch-validation.utils.ts#L38) · [Legacy response shapes](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/content-scripts/evm/injected/provider/evm-provider.ts#L34) |
| [Encrypted message envelope parser](#encrypted-message-compatibility) | **Extract** | Move the version check and hex/UTF-8/JSON parser. Run the same valid and malformed fixtures in Webpack and Hermes. Each wallet owns private-key access, approval, and decryption. Mobile support for the two dapp methods still needs device verification. | [Encrypted message parser](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-encrypted-message.utils.ts#L24) |

## Wallet data NFTs and alerts

| Candidate | Proposed classification | Proposed shared code | Existing source |
| --- | --- | --- | --- |
| [Light Node data contracts](#light-node-data-contracts) | **Extract** | Move discovery, history, pricing, NFT, verification, and catch-up types. Extract status mapping and pure response normalizers for contract metadata, security reasons, stale information, and pricing availability. Each app chooses base URLs, registration, fetch timing, and storage. | [Contract normalization](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-light-node.utils.ts#L108) · [Discovery and status types](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-light-node.utils.ts#L343) |
| [Token identity and visibility](#token-identity-and-visibility) | **Extract** | Extract native placeholder handling, contract-address identity, custom token metadata merge, sort rules, and verified/spam/hidden filtering with preferences passed in. Keep balances and caches scoped by account and network. | [Token identity](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens.utils.ts#L89) · [Visibility rules](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens.utils.ts#L535) · [Custom token merge](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens.utils.ts#L859) |
| [Balance and freshness data](#balance-and-freshness-data) | **Extract** | Share normalized account/network keys and plain cache entry or balance result shapes where both clients benefit. Extract pure balance calculations and known versus partial value flags. Each app sets cache lifetime, fetch concurrency, refresh triggers, and first-paint behavior. | [Cache entry and keys](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-discovery-cache.utils.ts#L9) · [Balance calculation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens.utils.ts#L1749) |
| [Indexed history](#indexed-history) | **Extract** | Extract stable event keys, deduplication, cursor merge, sorting, and operation classification. The extension already repeats the transaction hash and index merge in two places. Keep account and chain scoping in the inputs. Localized labels and RPC enrichment belong to the consuming app. | [History sorting and merge](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens-history.utils.ts#L1153) · [Duplicate merge in account actions](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/actions/active-account.actions.ts#L116) · [History event classification](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens-history.utils.ts#L224) |
| [NFT data and metadata](#nft-data-and-metadata) | **Extract** | Move NFT models, token ID normalization, ERC-1155 URI substitution, quantities, fallback naming, and portable remote HTTPS checks for length, credentials, and host. Each client handles local resources, object URLs, rendering of inline media, gateway selection, and download policy. | [NFT metadata helper](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/nft.utils.ts#L22) · [NFT quantities and names](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-nft-display.utils.ts#L9) · [Image URL checks](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/image-url.utils.ts#L102) |
| [Transaction alerts](#transaction-alerts) | **Extract** | Move the chain-and-transaction-hash identity and the mapping of successful, reverted, failed, cancelled, and replaced transactions. Use those facts when opening activity. Notification payloads, push delivery, unlock, and navigation belong to the app. | [Notification identity](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-pending-transactions-notifications.utils.ts#L16) · [Status mapping](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-pending-transactions-notifications.utils.ts#L59) |

## Portfolio Swap and checkout

The legacy LI.FI Swap History screen is scheduled for removal and is excluded from extraction. Use Portfolio’s current execution and activity API for history. LI.FI decoding or quote handling still used by an active swap is part of the review for that flow.

The bundled extension Portfolio, native Android screens, and hosted site are the consumers here. The iOS app uses the site through its standard dapp flow. All clients work against the existing Portfolio API. [Platform decision](README.md#portfolio-and-swap-by-platform)

| Candidate | Proposed classification | Proposed shared code | Existing source |
| --- | --- | --- | --- |
| [API contracts and parsers](#api-contracts-and-parsers) | **Extract** | Move the existing Portfolio API types and parsers for assets, quotes, feature flags, executions, activity, and fiat options. Share deterministic path and body construction for the existing API. Each client supplies its base URL, credentials, HTTP transport, and retries. | [Portfolio API types](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.interface.ts#L1) · [Parser exports](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L992) · [Client implementation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L523) |
| [Asset pickers and identity](#asset-pickers-and-identity) | **Extract** | Extract canonical asset and network identity, From/To pair eligibility, search, rank, and default selection. Move deterministic rules from `PortfolioFlowUtils` and the catalog parser. Live quotes determine route availability. The clients own cache persistence, compression, request scheduling, and rendering. | [Catalog parser](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L672) · [Eligibility and search](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-flow.utils.ts#L1508) · [Catalog cache](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-swap-catalog-cache.utils.ts#L225) |
| [Shortcut payload](#shortcut-payload) | **Extract** | Extract the public asset intent used to preselect the To asset by symbol, ecosystem, chain, and contract. Share parsing or serialization with the Android route and the hosted client. Wallet account selection comes from the native app or the web dapp connection. | [Swap shortcut fields and parsing](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/utils/portfolio-route.utils.ts#L41) |
| [Quote and recipient rules](#quote-and-recipient-rules) | **Extract** | Extract executable quote checks, amount hints and error mapping, supported recipient kinds, and recipient validation. Use portable rules for quote expiry or refresh eligibility where both clients need them. Each client controls when to request a quote and where to display checkout or recovery. | [Quote execution checks](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L111) · [Quote amount hints](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L262) · [Recipient validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-flow.utils.ts#L2151) |
| [Swap approvals and preview](#swap-approvals-and-preview) | **Extract** | Share required allowance comparison with the live allowance passed in, approval and permit data preparation, and decoded inbound or outbound swap-leg facts. Android owns its quote execution and native review. The website owns its execution and sends signing requests to Keychain. | [Approval data and allowance](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-evm-approval.utils.ts#L25) · [Permit transaction data](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-evm-permit.utils.ts#L124) · [Swap preview classifier](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-swap-preview.utils.ts#L291) |
| [Execution and activity mapping](#execution-and-activity-mapping) | **Extract** | Share normalized execution statuses, failure reasons and next actions, and `mergePortfolioHistoryPageOne` and page append. Use the same refreshed page-one behavior for the existing offset-based Portfolio history API. Each client stores its execution context, reports resulting hashes, and reconciles on resume. | [Execution parser](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L826) · [Activity status mapping](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/ui/portfolio-history-display.utils.ts#L170) · [History pagination](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-history-pagination.utils.ts#L25) |
| [Overview and allocation](#overview-and-allocation) | **Extract** | Extract balance breakdown, known-value totals, and allocation math with plain inputs. Preserve missing-price information and pass chart colors and localized labels from the UI where needed. | [Hive Engine balance breakdown](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-flow.utils.ts#L133) · [Allocation calculation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-allocation.utils.ts#L44) |
| [Fiat options and checkout](#fiat-options-and-checkout) | **Extract** | Move fiat country, payment method, and provider schemas, locale and currency mappings, and the checkout URL checks. Preserve the HTTPS check and the aggregator redirect for stored execution URLs. Supply the configured base URL to path construction. Each client opens checkout and handles the return. | [Fiat payment and country parsing](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L706) · [Locale to region](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-fiat-locale.utils.ts#L261) · [Execution redirect validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L123) |

## Hive overlap candidates

| Candidate | Proposed classification | Proposed shared code | Existing source |
| --- | --- | --- | --- |
| [Hive request payloads](#hive-request-payloads) | **Reuse + Extract** | Reuse compatible Commons request types and extract matching payload checks and key-selection rules. All four mobile authority-request builders set `method` to active and their approval handlers use the active key, matching the extension. Test the rule with both clients’ request shapes. Keep host-specific validation, anonymous-account selection, and existing error responses in the callers where they differ. | [Extension Hive validation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/content-scripts/hive/web-interface/hive-request-validation.ts#L14) · [Extension key requirements](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/requests.utils.ts#L24) · [Mobile key requirements](../../src/utils/keychain.utils.tsx#L234) · [Mobile authority request builder](../../src/components/browser/bridges/HiveKeychainBridge.ts#L95) · [Mobile approval handler](../../src/components/browser/requestOperations/AddAccountAuthority.tsx#L39) |
| [Hive and Hive Engine swaps](#hive-and-hive-engine-swaps) | **Reuse + Extract** | Reuse the Commons swap contracts. Extract the shared estimate path and save-body construction, plus the pending-history filter. Keep `partnerFee` and `partnerUsername` optional so each client sends its current payload. The app retains funding input sanitization and formatting, signing, network calls, and estimate-save timing. | [Extension Hive swaps](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/swap-token.utils.ts#L84) · [Mobile Hive swaps](../../src/utils/swapToken.utils.ts#L51) |
| [Hive account QR compatibility](#hive-account-qr-compatibility) | **Extract** | Both exporters already build batches of two accounts with one-based `index`, `total`, `data`, and the `keychain://add_accounts=` prefix. Extract that page builder and envelope. Each host prepares account records and preserves its existing base64 encoding. Use fixtures from both exporters to check the mobile scanner reads old and new exports. | [Extension Hive QR export](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/hive/pages/app-container/settings/accounts/export-accounts/exported-accounts-qr/exported-accounts-qr.component.tsx#L16) · [Mobile Hive QR scanner](../../src/screens/hive/wallet/WalletQRScanner.tsx#L35) · [Mobile Hive QR exporter](../../src/screens/hive/drawer/accounts/ExportQRAccounts.tsx#L58) |
| [Hive valuation and history](#hive-valuation-and-history) | **Reuse + Extract** | Reuse Commons history filters, CSV export, and vesting conversion. Extract the extension’s subtotal for liquid balances, savings, vesting, and HIVE/HBD locked in open Hive market orders. Each wallet supplies prices and locked amounts and handles token filtering and display formatting. | [Extension account valuation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/hive/utils/account.utils.ts#L483) · [Mobile account valuation](../../src/utils/price.utils.ts#L11) · [Existing history filters](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/history-filters.utils.ts#L93) |

## Translations for shared code

Commons returns stable codes and typed arguments for errors, warnings, and other messages it selects. When an existing function translates a message, extract the logic that chooses the code and its arguments. Each client keeps its translation keys, locale files, and formatting. Hive escrow history already uses this split. [Commons escrow message type](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/escrow-history.utils.ts#L16) · [Mobile escrow adapter](../../src/utils/escrowHistory.utils.ts#L4)

Use a shared-message adapter in each client to map codes to local keys and convert arguments to the expected format. For example, the code `spending_limit_exceeded` can map to the extension’s flat key and the mobile key `evm.swap.errors.spendLimit`. The extension adapter can supply positional arguments and the mobile adapter can supply named options. Type the mappings against the shared codes so a missing mapping is caught during development. [Extension translation helper](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/i18n.utils.ts#L269) · [Mobile translation helper](../../src/utils/localize.ts#L63)

## Package and verify each extraction

The table groups the 40 existing-code rows so a reviewer can plan small changes. Start with the three helpers described below, then split the remaining groups into changes that can each switch callers and pass their own regression tests. The linked inventory sections identify the source files and exact declarations.

| Group | Callers to switch or check | A regression case to keep |
| --- | --- | --- |
| [Identity and chain values](#address-identity-and-chain-values) and [wallet setup](#wallet-setup-and-accounts) · 8 rows | Injected and background provider, seed import and derivation, multichain selector, and duplicate import checks | Case-only changes produce no extra account event. The same phrase and index yield the same address. Existing selector order survives new accounts. |
| [Networks, amounts, and transactions](#networks-amounts-and-transactions) · 6 rows | Network settings, fee and send review, pending-transaction handling | Reject a chain ID mismatch. Encode a fractional token amount exactly. An ambiguous broadcast stays pending until reconciled. |
| [Dapp protocol and review](#dapp-protocol-and-signing-review) · 8 rows | Provider validators, signature prompts, transaction decoder and spending warnings | Keep the extension’s error and warning for a malformed request or a mismatched sign-in origin. Compare encrypted envelopes with fixed examples. |
| [Wallet data, NFTs, and alerts](#wallet-data-nfts-and-alerts) · 6 rows | Light Node response consumers, token and NFT views, history merge, and incoming alerts | Keep distinct same-symbol tokens on different chains, deduplicate overlapping history pages, and preserve missing data as unavailable. |
| [Portfolio, Swap, and checkout](#portfolio-swap-and-checkout) · 8 rows | Portfolio API parsing, pickers, quote review, execution status, allocation, and checkout | Preserve asset preselection, reject an expired quote, and keep the existing checkout redirect rules. |
| [Hive overlaps](#hive-overlap-candidates) · 4 rows | Hive request validation, swap estimate and save, account QR export, and wallet totals | Verify authority requests use the active key, older Hive QR pages still scan, and an open order contributes to total holdings only. |

- In M1, start with provider account identity, chain ID helpers, and derivation paths. Continue with the other agreed existing rules and contracts, including exact amount encoding. Switch extension callers to the shared imports and verify each batch before mobile feature work starts.
- For the first account-identity change, verify the injected provider and background provider state against the same fixtures. A case-only address change should produce no extra `accountsChanged` event, duplicates should collapse, and reordering distinct accounts should remain observable. Commons 1.14.0 has build and lint scripts but no test script. Exercise the packed export in the existing consumer test suites and keep expected results independent of the new implementation. [Provider implementation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm-provider-value.utils.ts#L8) · [Background regression test](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/__tests__/background/evm/evm-provider-state.utils.test.ts#L152) · [Commons scripts](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/package.json#L10)
- Check existing imports from the package root and from `lib/interfaces/keychain`, `lib/swaps/swap.interface`, and `lib/utils/images.utils` when adding the EVM entry point. Include a type check as well as a runtime import. The injected provider must be able to load account identity without pulling signing or mnemonic code into the page. [Extension interface import](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/keychain.interface.ts#L1) · [Mobile swap import](../../src/utils/swapToken.utils.ts#L9) · [Mobile image import](../../src/components/hive/CurrencyIcon.tsx#L4)
- Keep existing Hive package imports usable. Use the planned EVM entry point and verify the packed library in Webpack with LavaMoat and Metro with Hermes on iOS and Android. Commons currently emits ES6/CommonJS. Test `BigInt`, `URL`, `TextEncoder`, `Buffer`, and secure randomness where a module needs them. Compare Hive-only startup and bundle loading against the M1 baseline. [Commons build configuration](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/tsconfig.json#L1) · [Mobile Metro configuration](../../metro.config.js#L25)
- Carry over extension fixtures for mixed-case addresses, equivalent chain IDs, restored accounts, exact amounts, request errors, approvals, interrupted submissions, and malformed API responses. Run the relevant fixtures in each consumer and exercise runtime adapters in their own integration tests. [Wallet tests](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/__tests__/utils/evm-wallet.utils.test.ts#L19) · [EVM request tests](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/__tests__/content-scripts/evm/evm-request-validation.test.ts#L65) · [Spending permission tests](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/__tests__/popup/evm/utils/evm-spending-permission.utils.test.ts#L11) · [Portfolio parser tests](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/__tests__/portfolio/portfolio-api.parser.test.ts)
- Each app owns credentials, unlock, permission enforcement, trusted tab or frame identity, navigation, native review, transport, persistence, polling, and push delivery. Commons supplies plain data, deterministic rules, and agreed protocol contracts to those boundaries.

## Source declaration index

### Address identity and chain value declarations

#### Account identity

- Extension · [`evm-provider-value.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm-provider-value.utils.ts#L1)
  - **Functions** — `normalizeAccount`, `normalizeEvmAccounts`, `areEvmAccountsEqual`, `normalizeEvmChainId`,
    `areEvmChainIdsEqual`

#### Address checks and display

- Extension · [`evm-address.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-address.utils.ts#L3)
  - **Functions** — `isValidEvmAddress`
  - **Constants and other values** — `EvmAddressUtils`
- Extension · [`evm-format.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-format.utils.ts#L6)
  - **Functions** — `formatAddress`
  - **Constants and other values** — `EvmFormatUtils`

#### Chain ID conversions

- Extension · [`evm-signature-binding.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-signature-binding.utils.ts#L1)
  - **Functions** — `parseChainId`, `compareChainIds`, `toHexChainId`, `toDecimalChainId`
  - **Types** — `ChainIdBinding`
- Extension · [`custom-evm-chain-form.component.tsx`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/pages/home/settings/evm-custom-chains/custom-evm-chain-form.component.tsx#L29)
  - **Functions** — `normalizeEvmChainIdInput`
- Extension · [`evm-light-node.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-light-node.utils.ts#L29)
  - **Functions** — `evmChainIdToDecimalPathSegment`
- Extension · [`evm-request-validation.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/content-scripts/evm/evm-request-validation.ts#L23)
  - **Constants and other values** — `EVM_CHAIN_ID_REGEX`

#### Derivation paths

- Extension · [`wallet.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L42)
  - **Functions** — `deriveWallets`, `addAddressToSeed`
  - **Constants and other values** — `INITIAL_PATH`
- Extension · [`wallet.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/wallet.interface.ts#L28)
  - **Types** — `StoredEvmWalletAddress`, `WalletWithBalance`

### Wallet setup and account declarations

#### Software account derivation

Use the derivation and validation portions of the listed wallet functions. Their callers own secure storage and account discovery.

- Extension · [`wallet.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L271)
  - **Functions** — `getWalletWithoutMnemonic`, `getAccountAddress`, `getWalletFromSeedPhrase`,
    `getWalletFromPrivateKey`, `buildImportedWallet`, `getMnemonicPhraseFromWallet`, `createWallet`
  - **Constants and other values** — `EvmWalletUtils`
- Extension · [`wallet.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/wallet.interface.ts#L24)
  - **Types** — `StoredSeed`, `StoredEvmImportedAccount`, `EvmImportedWallet`

#### Public account models

- Extension · [`wallet.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/wallet.interface.ts#L4)
  - **Interfaces** — `SavedAddresses`
  - **Types** — `StoredEvmWalletAddress`, `EvmAccountPublic`
  - **Enums** — `EvmAccountSource`
- Extension · [`evm-account.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-account.utils.ts#L9)
  - **Functions** — `getEvmAccountAddress`, `getAccountName`, `getAccountFullname`, `getDefaultSeedName`,
    `getSeedName`
  - **Types** — `EvmAccountDisplayFields`

#### Account selector ordering

- Extension · [`account-selector-order.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/account-selector-order.interface.ts#L1)
  - **Interfaces** — `AccountSelectorDisplayOrderPayload`
  - **Types** — `AccountSelectorOrderRef`
- Extension · [`account-selector-order.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/utils/account-selector-order.utils.ts#L14)
  - **Functions** — `getOrderRefKey`, `isHiveOrderRef`, `isEvmOrderRef`, `getEvmOrderRefs`,
    `areEvmOrderRefsEqual`, `hiveRefFromAccount`, `evmRefFromAccount`, `buildAccountSelectorListItems`,
    `buildDefaultDisplayOrder`, `mergeDisplayOrder`, `sortListItemsByDisplayOrder`, `buildOrderedListItems`,
    `reorderHiveAccountsByRefs`, `toOrderRef`, `toOrderRefs`
  - **Types** — `AccountSelectorListItem`
  - **Constants and other values** — `AccountSelectorOrderUtils`

#### Duplicate account rules

- Extension · [`wallet.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/wallet.utils.ts#L223)
  - **Functions** — `getStoredSourceAccountAddress`, `hasStoredWalletAddress`, `normalizeSeedAccountOrders`,
    `mergeImportedEvmAccountsToExistingAccounts`
- Mobile · [`accounts.ts`](../../src/actions/accounts.ts#L29)
  - **Functions** — `addAccount`

#### EVM account QR payload

**Landed declarations (local Commons).** Versioned envelope for seed and imported-key entries, labels, derivation metadata, Base64 codecs, validation, and one-entry paging.

- Commons · [`evm-account-qr.utils.ts`](../../../hive-keychain-commons/src/evm/evm-account-qr.utils.ts)
  - **Functions** — `encodeEvmAccountQrPayload`, `decodeEvmAccountQrPayload`, `parseEvmAccountQrPayload`, `buildEvmAccountQrPages`, `encodeEvmAccountQrPages`, `isEvmAccountQrUrl`
  - **Types** — `EvmQrPayload`, `EvmQrSeedExport`, `EvmQrImportedExport`, `EvmAccountQrPage`
  - **Constants** — `EVM_ACCOUNT_QR_PREFIX`, `EVM_ACCOUNT_QR_TYPE`, `EVM_ACCOUNT_QR_VERSION`
- Extension · [`evm-account-qr-export.utils.ts`](../../../hive-keychain-extension/src/popup/evm/utils/evm-account-qr-export.utils.ts) · [`exported-evm-accounts-qr.component.tsx`](../../../hive-keychain-extension/src/popup/evm/pages/home/settings/evm-accounts/exported-evm-accounts-qr/exported-evm-accounts-qr.component.tsx)
  - **Functions** — `buildEvmQrAccountsFromStoredSources`, `buildEvmAccountQrExportUrls`
- Mobile · [`evm-account-qr.utils.ts`](../../src/utils/evm/evm-account-qr.utils.ts) · [`WalletQRScanner.tsx`](../../src/screens/hive/wallet/WalletQRScanner.tsx#L35)
  - **Functions** — `buildEvmAccountQrPayload`, `buildEvmAccountQrUrls`

### Network amount and transaction declarations

#### Network metadata and RPC URLs

- Extension · [`chains.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/interfaces/chains.interface.ts#L3)
  - **Interfaces** — `Chain`, `EvmChain`, `MultichainRpc`, `BlockExplorer`
  - **Types** — `EvmMainToken`
  - **Enums** — `ChainType`, `BlockExplorerType`
- Extension · [`evm-rpc-url.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc-url.utils.ts#L1)
  - **Functions** — `isValidHttpsRpcUrl`, `isValidHttpOrHttpsRpcUrl`, `isHttpRpcUrl`, `assertValidHttpsRpcUrl`,
    `assertValidHttpOrHttpsRpcUrl`, `assertValidHttpsRpcUrls`
  - **Constants and other values** — `EvmRpcUrlUtils`
- Extension · [`evm-rpc.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc.utils.ts#L292)
  - **Functions** — `isValidRpcForChainId`
- Extension · [`evm-requests.interfaces.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-requests.interfaces.ts#L1)
  - **Interfaces** — `AddChainRequest`

#### RPC errors and retries

- Extension · [`evm-rpc.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc.utils.ts#L19)
  - **Functions** — `isEvmRpcInfrastructureFailure`
- Extension · [`ethers.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/ethers.utils.ts#L161)
  - **Functions** — `getCallExceptionMessage`, `getErrorMessage`
- Extension · [`evm-errors.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-errors.interface.ts#L1)
  - **Interfaces** — `EtherRPCCustomError`

#### Exact amounts and units

- Extension · [`evm-transfer.component.tsx`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/pages/home/transfer/evm-transfer.component.tsx#L86)
  - **Functions** — `toDecimalString`, `formatExactDecimalWithCommas`, `getEvmTransferDisplayAmount`,
    `getEvmTransferValueHex`, `getEvmTransferMaxAmount`
- Extension · [`evm-format.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-format.utils.ts#L3)
  - **Functions** — `addHexPrefix`, `gweiToWei`, `weiToGwei`, `etherToGwei`, `etherToWei`, `formatTokenValue`,
    `formatTokenBalance`, `formatGweiFromWei`, `formatGweiFromEth`
  - **Constants and other values** — `GWEI`, `WEI`
- Extension · [`evm-transactions.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-transactions.utils.ts#L196)
  - **Functions** — `getWeiFromGwei`

#### Fee calculations and warnings

- Extension · [`ethers.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/ethers.utils.ts#L19)
  - **Functions** — `getBufferedGasLimit`
  - **Constants and other values** — `SIMPLE_TRANSFER_GAS_LIMIT_BUFFER`, `CONTRACT_CALL_GAS_LIMIT_BUFFER`
- Extension · [`gas-fee.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/gas-fee.utils.ts#L26)
  - **Functions** — `isPlausibleGasLimit`, `getFallbackGasLimit`, `isGasFeeEstimateInvalid`,
    `feeFromGweiAndGasLimit`, `getBaseFeeInGwei`, `isLegacyTransactionType`, `getTierEstimatedGasPriceInGwei`,
    `getMinGasPriceInGwei`, `getChainMinGasPriceInGwei`, `applyChainMinGasPrice`,
    `getCappedLegacyGasPriceInGwei`, `getLegacyTierGasPriceInGwei`, `getCappedLegacyGasPriceInWei`,
    `buildFullEstimationFromEstimates`
  - **Constants and other values** — `MAX_PLAUSIBLE_DAPP_GAS_LIMIT`, `MIN_PLAUSIBLE_DAPP_GAS_LIMIT`,
    `DEFAULT_SIMPLE_TX_GAS_LIMIT`, `DEFAULT_CONTRACT_CALL_GAS_LIMIT`
- Extension · [`rpc-gas-fee-estimator.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/rpc-gas-fee-estimator.utils.ts#L9)
  - **Functions** — `toGweiString`, `applyMinPriorityFeeGwei`, `buildEip1559Tier`, `buildLegacyTier`
  - **Interfaces** — `RpcGasOracleEstimates`, `RpcGasTierEstimate`
  - **Constants and other values** — `MIN_SUGGESTED_PRIORITY_FEE_GWEI`, `EIP1559_TIER_SETTINGS`,
    `LEGACY_TIER_MULTIPLIERS`
- Extension · [`evm-gas-price-error.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-gas-price-error.utils.ts#L1)
  - **Functions** — `collectErrorTextValues`, `getErrorText`, `getMinimumGasPriceWeiFromError`,
    `isInsufficientGasPriceError`
  - **Constants and other values** — `EvmGasPriceErrorUtils`
- Extension · [`gas-fee.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/gas-fee.interface.ts#L5)
  - **Interfaces** — `GasFeeEstimationBase`, `FullGasFeeEstimation`, `GasFeeEstimationExtraInfo`
  - **Enums** — `EvmFeeTrend`

#### Transaction and receipt data

- Extension · [`evm-transactions.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-transactions.interface.ts#L26)
  - **Functions** — `normalizeTransactionType`, `isBlobOrDelegationTransactionType`, `hasBlobOrDelegationFields`,
    `hasUnsupportedTransactionPayload`, `coerceWalletTransactionType`
  - **Interfaces** — `ProviderTransactionData`, `EvmTransactionResolvedPayload`
  - **Enums** — `EvmTransactionType`, `EvmTransactionResolvedStatus`
  - **Constants and other values** — `UNSUPPORTED_BLOB_OR_DELEGATION_TRANSACTION_MESSAGE`,
    `BLOB_OR_DELEGATION_FIELDS`
- Extension · [`evm-transactions.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-transactions.utils.ts#L162)
  - **Functions** — `coerceSignedTransactionType`, `getTransactionType`, `getTransactionData`,
    `providerTransactionDataFromResponse`
- Extension · [`evm-transaction-submission.module.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-transaction-submission.module.ts#L207)
  - **Functions** — `toReceipt`
- Extension · [`evm-call-batch.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/evm-call-batch.interface.ts#L44)
  - **Interfaces** — `EvmCallReceipt`, `EvmCallsStatus`

#### Pending submissions and nonce handling

Use the comparisons and result classification in the journal functions. Their caller owns the journal and concurrency.

- Extension · [`evm-transaction-submission.module.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-transaction-submission.module.ts#L52)
  - **Functions** — `isFinished`, `prune`, `reserve`, `markBroadcast`, `release`, `commit`, `hasSameCall`,
    `reconcileJournal`
- Extension · [`evm-transactions.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-transactions.utils.ts#L42)
  - **Functions** — `normalizePendingTransactions`, `getPendingTransactionNonce`,
    `getBlockingLocalPendingTransaction`, `getHighestNonceInPendingTransaction`
- Extension · [`evm-call-batch.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/evm-call-batch.interface.ts#L62)
  - **Interfaces** — `EvmSubmissionTransaction`, `EvmTransactionSubmission`
- Extension · [`evm-tokens.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-tokens.interface.ts#L89)
  - **Interfaces** — `EvmPendingTransaction`, `UserPendingTransactions`, `PendingTransactionData`

#### Custom network QR payload

**Planned declarations.** A separate versioned custom network envelope and functions to encode, decode, and validate it. The existing symbols below provide the network checks and types.

- Extension · [`custom-evm-chain-form.component.tsx`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/pages/home/settings/evm-custom-chains/custom-evm-chain-form.component.tsx#L29)
  - **Functions** — `normalizeEvmChainIdInput`
- Extension · [`chains.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/interfaces/chains.interface.ts#L16)
  - **Interfaces** — `EvmChain`, `MultichainRpc`, `BlockExplorer`
- Extension · [`evm-rpc-url.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc-url.utils.ts#L1)
  - **Functions** — `isValidHttpsRpcUrl`, `isValidHttpOrHttpsRpcUrl`
- Extension · [`evm-rpc.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-rpc.utils.ts#L292)
  - **Functions** — `isValidRpcForChainId`

### Dapp protocol and signing review declarations

#### Provider contracts

- Extension · [`evm-methods.list.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-methods/evm-methods.list.ts#L3)
  - **Functions** — `doesMethodExist`
  - **Enums** — `EvmRequestMethod`
  - **Constants and other values** — `EvmRestrictedMethods`, `EvmNeedPermissionMethods`,
    `EvmMethodPermissionMap`, `EvmUnrestrictedMethods`
- Extension · [`evm-permission.list.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-methods/evm-permission.list.ts#L1)
  - **Enums** — `EvmRequestPermission`
- Extension · [`evm-provider.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/evm-provider.interface.ts#L6)
  - **Functions** — `getEvmProviderRpcError`, `getEvmProviderRpcFullError`, `getUnrecognizedChainIdError`,
    `getErrorFromEtherJS`
  - **Interfaces** — `RequestArguments`, `EIP6963ProviderInfo`, `EvmRequest`, `EvmDappInfo`, `ProviderRpcError`,
    `ProviderRpcErrorItem`, `EvmWalletPermissions`
  - **Types** — `EvmWalletOriginPermissions`
  - **Enums** — `EvmEventName`
  - **Constants and other values** — `ProviderRpcErrorList`

#### Request validation

- Extension · [`evm-request-validation.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/content-scripts/evm/evm-request-validation.ts#L23)
  - **Functions** — `getProviderRpcError`, `assertParamsArray`, `assertEvmAddressParam`,
    `getSafeAddChainRpcUrls`, `validateEvmRequest`, `validateRequest`
  - **Constants and other values** — `EVM_CHAIN_ID_REGEX`
- Extension · [`request-payload.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/request-payload.utils.ts#L1)
  - **Functions** — `getJsonByteSize`, `isValidRequestId`, `getMaxRequestBytes`, `getRequestPayloadSize`
  - **Constants and other values** — `MAX_REQUEST_BYTES`, `HIVE_TRANSACTION_BYTES`, `EVM_TRANSACTION_BYTES`,
    `EVM_MESSAGE_SIGN_BYTES`, `EVM_TRANSACTION_METHODS`, `EVM_MESSAGE_SIGN_METHODS`, `RequestPayloadUtils`
- Extension · [`watch-asset.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/utils/watch-asset.utils.ts#L18)
  - **Functions** — `isWatchAssetRequest`, `isValidWatchAssetRequest`, `getWatchAssetAddress`
  - **Constants and other values** — `WATCH_ASSET_INVALID_PARAMS_ERROR`
- Extension · [`evm-requests.interfaces.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-requests.interfaces.ts#L1)
  - **Interfaces** — `AddChainRequest`

#### Origin parsing and signature binding

- Extension · [`browser-origin.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/browser-origin.utils.ts#L1)
  - **Functions** — `getUrl`, `getOriginFromUrl`, `getHostnameFromUrl`
- Extension · [`evm-signature-binding.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-signature-binding.utils.ts#L1)
  - **Functions** — `parseChainId`, `compareChainIds`, `toHexChainId`, `toDecimalChainId`,
    `isSpendingPermitPrimaryType`, `readSiweField`, `hostnameFromAuthority`, `parseSiweMessage`,
    `normalizeOrigin`, `getSiweBindingIssues`
  - **Types** — `ChainIdBinding`, `ParsedSiweMessage`, `SiweBindingContext`, `SiweBindingIssue`
  - **Constants and other values** — `SPENDING_PERMIT_PRIMARY_TYPES`, `SIWE_HEADER_PATTERN`,
    `EvmSignatureBindingUtils`

#### ABI decoding and review data

- Extension · [`abi.data.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/reference-data/abi.data.ts#L10)
  - **Functions** — `getAbiFromType`
  - **Constants and other values** — `Erc20Abi`, `ERC721Abi`, `ERC721EnumerableAbi`, `ERC1155Abi`, `LiFiAbi`,
    `AbiList`
- Extension · [`abi-protocol-decode.data.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/reference-data/abi-protocol-decode.data.ts#L7)
  - **Functions** — `parseIface`
  - **Constants and other values** — `Erc20Eip2612PermitAbi`, `UniswapV2RouterAbiMinimal`,
    `UniswapV3SwapRouterAbiMinimal`, `Weth9AbiMinimal`, `Multicall2AbiMinimal`, `Multicall3AbiMinimal`,
    `GnosisSafeAbiMinimal`, `GenericStakingAbiMinimal`, `GenericOptimisticBridgeAbiMinimal`,
    `SeaportMarketplaceAbiMinimal`, `ProtocolDecodeOnlyAbiList`
- Extension · [`evm-tokens.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-tokens.interface.ts#L4)
  - **Interfaces** — `EvmAbi`
  - **Enums** — `EVMSmartContractType`
- Extension · [`evm-transaction-parser.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-transaction-parser.utils.ts#L69)
  - **Functions** — `getDisplayInputType`, `getErc20DecodedFieldName`, `resolveErc20TransferFromDecodedArgs`,
    `shouldDisplayBalanceChange`, `collectRecipientAddressesFromDecodedArgs`, `findAbiFromDataBySelector`,
    `findAbiFromData`, `getBundledAbiByDataSelector`, `parseData`, `parseArgs`
  - **Enums** — `EvmInputDisplayType`
- Extension · [`evm-transactions.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-transactions.interface.ts#L156)
  - **Interfaces** — `EvmTransactionDecodedData`, `EvmTransactionDecodedDataInput`, `EvmTransactionInfo`,
    `TransactionConfirmationField`, `TransactionConfirmationFields`

#### Spending and risk classification

- Extension · [`evm-spending-permission.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-spending-permission.utils.ts#L10)
  - **Functions** — `normalizeName`, `isNftTokenType`, `isUnlimitedAmount`, `toBigIntValue`, `toAddress`,
    `toBoolean`, `asRecord`, `readNamed`, `findInputIndex`, `allowanceEntry`, `operationNameKeyFor`,
    `permissionFromEntries`, `classifyApprove`, `classifySetApprovalForAll`, `classifyPermitCall`,
    `classifyDecodedCall`, `tokenFromRecord`, `allowanceFromDetails`, `classifyPermitMessage`,
    `classifyPermit2Allowances`, `classifyPermit2Transfer`, `classifyTypedData`, `formatWarningLabel`,
    `buildWarning`, `findAmountField`, `applyDecodedFields`
  - **Types** — `SpendingPermissionKind`, `SpendingAmountBits`, `SpendingPermissionEntry`,
    `ClassifiedSpendingPermission`, `DecodedCallInput`, `ClassifyDecodedCallParams`, `TypedDataMessage`
  - **Constants and other values** — `MAX_UINT256`, `MAX_UINT160`, `APPROVE_AMOUNT_NAMES`,
    `APPROVE_SPENDER_NAMES`, `NFT_TOKEN_ID_NAMES`, `OPERATOR_NAMES`, `BOOL_NAMES`, `EvmSpendingPermissionUtils`
- Extension · [`evm-security-reason.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-security-reason.utils.ts#L1)
  - **Functions** — `getWarningForReason`, `getWarningForRugPullReason`, `buildWarningsForSecurityReasons`,
    `buildWarningsForRugPullReasons`
  - **Types** — `EvmSecurityReasonWarningMessage`, `EvmSecurityReasonWarningContext`
  - **Constants and other values** — `ADDRESS_REASON_MESSAGE_KEYS`, `RUG_PULL_REASON_MESSAGE_KEYS`,
    `ADDRESS_FALLBACK_MESSAGE`, `DOMAIN_FALLBACK_MESSAGE`, `RUG_PULL_FALLBACK_MESSAGE`, `EvmSecurityReasonUtils`
- Extension · [`evm-transaction-parser.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-transaction-parser.utils.ts#L425)
  - **Functions** — `getHighestWarning`, `getHighestWarningLevel`, `normalizeVerificationInformation`
- Extension · [`evm-transactions.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-transactions.interface.ts#L122)
  - **Interfaces** — `EvmTransactionWarning`, `EvmAddressVerificationFlags`,
    `EvmTransactionVerificationInformation`
  - **Types** — `EvmGroupedSecurityWarningDetail`, `EvmGroupedSecurityWarningExtraData`
  - **Enums** — `EvmTransactionWarningLevel`, `EvmTransactionWarningType`

#### Software signing compatibility

- Extension · [`evm-signer.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-signer.utils.ts#L108)
  - **Functions** — `getTypedDataMessage`, `signMessage`, `signTypedMessage`, `signTransaction`
  - **Constants and other values** — `EvmSignerUtils`

#### Batched and legacy requests

Use the batch validation and serializable request and result contracts. The apps own batching execution, signing, and provider transport.

- Extension · [`evm-call-batch.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/evm-call-batch.interface.ts#L1)
  - **Interfaces** — `EvmCallCapability`, `EvmCall`, `EvmSendCallsParams`, `EvmCallFees`, `EvmPreparedCall`,
    `EvmCallBatchPreview`, `EvmCallReceipt`, `EvmCallsStatus`, `EvmSubmissionTransaction`,
    `EvmTransactionSubmission`
- Extension · [`evm-call-batch-validation.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-call-batch-validation.utils.ts#L4)
  - **Functions** — `isObject`, `error`, `assertId`, `validateCapabilities`, `validateSendCalls`,
    `validateGetCapabilities`
  - **Constants and other values** — `MAX_CALLS`, `EvmCallBatchValidationUtils`
- Extension · [`evm-provider.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/content-scripts/evm/injected/provider/evm-provider.ts#L19)
  - **Functions** — `toLegacyRpcResponse`, `toLegacyRpcError`
  - **Types** — `LegacyRpcPayload`, `LegacyRpcCallback`

#### Encrypted message compatibility

The extension supports two requests for software accounts. `eth_getEncryptionPublicKey` derives the account’s X25519 public key. A dapp can encrypt a message to that key and later call `eth_decrypt` to ask the wallet to return the plaintext. Both wallet operations use the EVM private key bytes. An API that only signs transactions or messages cannot perform them. [Extension implementation](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-requests.utils.ts#L176)

A desktop JavaScriptCore check used the extension parser and TweetNaCl with a disposable software account. It reproduced the extension’s encryption public key, recovered the same Unicode plaintext from an extension-format message, and rejected an altered ciphertext and a wrong key. Mobile currently has no handler for either method. To verify parity, repeat the fixture through a test dapp in Keychain’s in-app browser on iOS and Android release builds. Cover native approval and rejection, keep the private key in the wallet, and check that only the originating request receives the result. These are legacy compatibility methods that MetaMask has deprecated. [Mobile browser bridge](../../src/components/browser/Tab.tsx) · [MetaMask deprecation notice](https://metamask.io/en-GB/news/metamask-api-method-deprecation)

- Extension · [`evm-encrypted-message.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/evm/evm-encrypted-message.utils.ts#L3)
  - **Functions** — `isNonEmptyString`, `isHexEncodedEncryptedMessage`, `validateEncryptedData`,
    `parseEncryptedMessage`
  - **Constants and other values** — `ENCRYPTED_MESSAGE_VERSION`, `INVALID_ENCRYPTED_MESSAGE_ERROR`, `HEX_REGEX`,
    `EvmEncryptedMessageUtils`

### Wallet data NFT and alert declarations

#### Light Node data contracts

- Extension · [`evm-light-node.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-light-node.utils.ts#L46)
  - **Functions** — `normalizeNonEmptyString`, `normalizeCoingeckoIdFromPayload`, `normalizeProxyTarget`,
    `normalizeSecurityCheck`, `normalizeContract`, `normalizeDomainForLightNode`, `isCatchupStatusPending`
  - **Types** — `LightNodeHistoryDetailItem`, `LightNodeHistoryFlow`, `LightNodeHistoryFlowWithMeta`,
    `LightNodeHistoryItem`, `HistoryDetailItem`, `HistoryFlowWithMeta`, `HistoryItem`, `HistoryFlow`,
    `DiscoveredErc20Token`, `DiscoveredToken`, `DiscoveredTokensResponse`, `DiscoveryChainMetadata`,
    `DiscoveredTokensChainGroup`, `DiscoveredTokensAllChainsResponse`, `DiscoveredNftsResponse`,
    `NftDiscoveryCollectionResponse`, `NftDiscoveryItemResponse`
  - **Enums** — `CatchupStatus`, `PricingStatus`
- Extension · [`evm-light-node.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-light-node.interface.ts#L1)
  - **Interfaces** — `EvmLightNodeRegisteredAddresses`, `EvmLightNodeContractResponse`
  - **Types** — `EvmLightNodeSecurityCheck`, `EvmLightNodeContractMetadataBase`,
    `EvmLightNodeContractTokenMetadata`, `EvmLightNodeContractNftMetadata`, `EvmLightNodeContractMetadata`,
    `EvmLightNodeContractPrice`

#### Token identity and visibility

- Extension · [`evm-tokens.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens.utils.ts#L57)
  - **Functions** — `normalizeCustomTokenAddress`, `isNativeTokenPlaceholderAddress`,
    `normalizeCustomTokenMetadata`, `normalizeCustomToken`, `buildCustomErc20TokenInfo`,
    `isNativeTokenPlaceholder`, `normalizeTokenFilterAddress`, `getErc20FilterAddress`,
    `filterTokensBasedOnSettings`, `mergeCustomErc20TokenInfos`, `sortTokens`, `normalizeAbi`, `getTokenType`,
    `mapLightNodeContractToTokenInfo`
  - **Interfaces** — `EvmTokenSettingsFilterOptions`
  - **Constants and other values** — `NATIVE_TOKEN_PLACEHOLDER_ADDRESS`
- Extension · [`evm-tokens.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-tokens.interface.ts#L4)
  - **Interfaces** — `EvmAbi`, `EvmSmartContractInfoBase`, `EvmSmartContractInfoNative`,
    `EvmSmartContractNonNativeBase`, `EvmLpV2Token`, `EvmLpV2Pair`, `EvmSmartContractInfoErc20`,
    `EvmSmartContractInfoErc721`, `EvmSmartContractInfoErc1155`, `EvmCustomTokens`
  - **Types** — `EvmSmartContractInfo`
  - **Enums** — `EVMSmartContractType`
- Extension · [`evm-custom-tokens.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-custom-tokens.interface.ts#L16)
  - **Interfaces** — `EvmCustomErc20TokenMetadata`, `EvmCustomTokenMetadataErc20`, `EvmCustomToken`
  - **Types** — `EvmCustomTokenMetadata`
- Extension · [`evm-settings.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-settings.interface.ts#L6)
  - **Interfaces** — `EvmSmartContractsSettings`

#### Balance and freshness data

- Extension · [`evm-discovery-cache.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-discovery-cache.utils.ts#L9)
  - **Functions** — `normalizeChainKey`, `normalizeWalletKey`
  - **Types** — `EvmDiscoveryCacheEntry`, `EvmDiscoveryCache`
- Extension · [`evm-tokens.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens.utils.ts#L367)
  - **Functions** — `getTotalBalanceInUsd`, `getTotalBalanceInMainToken`, `getBalanceDecimals`,
    `buildBalanceDetails`
  - **Interfaces** — `EvmTokenBalanceResult`
- Extension · [`active-account.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/active-account.interface.ts#L11)
  - **Interfaces** — `EvmActiveAccountLoadMetadata`, `NativeAndErc20Token`
  - **Types** — `EvmActiveAccountDataSource`

#### Indexed history

- Extension · [`evm-tokens-history.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens-history.utils.ts#L37)
  - **Functions** — `toKnownOpName`, `toTimestamp`, `toTransactionIndex`, `getFlowAmount`,
    `getFlowContractAddress`, `getEmptyHistory`, `getVisibleHistoryItem`, `getEventKey`, `sortEvents`
  - **Types** — `KnownOpName`
- Extension · [`active-account.actions.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/actions/active-account.actions.ts#L116)
  - **Functions** — `getHistoryEventKey`, `sortHistoryEvents`, `mergeEvmHistory`
- Extension · [`evm-tokens-history.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-tokens-history.interface.ts#L4)
  - **Interfaces** — `EvmUsersHistory`, `EvmUserHistory`, `EvmLocalHistory`, `EvmUserHistoryItem`,
    `EvmUserHistoryItemDetail`, `EvmTokenTransferInHistoryItem`, `EvmTokenTransferOutHistoryItem`
  - **Enums** — `EvmUserHistoryItemDetailType`, `EvmUserHistoryItemType`
- Extension · [`evm-tokens-history-parser.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens-history-parser.utils.ts#L1171)
  - **Functions** — `inferTransactionTokenKindFromTx`
  - **Types** — `TransactionTokenKind`

#### NFT data and metadata

- Extension · [`nft.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/nft.utils.ts#L15)
  - **Functions** — `getTokenIdForUriTemplate`, `getImgFromMetadata`
- Extension · [`evm-nft-display.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-nft-display.utils.ts#L9)
  - **Functions** — `isErc1155Item`, `getNftOwnedQuantity`, `getCollectionOwnedQuantity`, `getNftDisplayName`,
    `formatNftStandard`, `namesMatch`, `getNftContractExplorerUrl`
  - **Constants and other values** — `EvmNftDisplayUtils`
- Extension · [`evm-tokens.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-tokens.utils.ts#L119)
  - **Functions** — `normalizeCustomNftTokenId`, `normalizeCustomNft`
- Extension · [`image-url.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/image-url.utils.ts#L1)
  - **Functions** — `getSafeImageUrl`, `getSafeImageUrlForOrigin`
  - **Constants and other values** — `MAX_REMOTE_IMAGE_URL_LENGTH`, `MAX_INLINE_IMAGE_URL_LENGTH`,
    `SAFE_DATA_IMAGE_PREFIX`
- Extension · [`evm-ntf.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-ntf.interface.ts#L1)
  - **Interfaces** — `EvmNFTMetadataAttribute`, `EvmNFTMetadata`
- Extension · [`active-account.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/active-account.interface.ts#L48)
  - **Interfaces** — `EvmErc721Token`, `EvmErc721TokenCollectionItem`, `EvmErc1155TokenCollectionItem`,
    `EvmErc1155Token`
- Extension · [`evm-custom-tokens.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-custom-tokens.interface.ts#L37)
  - **Interfaces** — `EvmCustomNft`

#### Transaction alerts

- Extension · [`evm-pending-transactions-notifications.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-pending-transactions-notifications.utils.ts#L16)
  - **Functions** — `getTransactionNotificationId`, `getStatusFromWaitError`, `getTransactionResponseParams`,
    `getTransactionReceiptParams`
  - **Constants and other values** — `NOTIFICATION_ID_PREFIX`
- Extension · [`evm-transactions.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/interfaces/evm-transactions.interface.ts#L288)
  - **Interfaces** — `EvmTransactionResolvedPayload`
  - **Enums** — `EvmTransactionResolvedStatus`

### Portfolio Swap and checkout declarations

#### API contracts and parsers

The interface and parser lists include their private support declarations. The client methods show where request paths and payloads come from.

- Extension · [`portfolio-api.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.interface.ts#L1)
  - **Functions** — `isPortfolioEvmTransaction`, `isPortfolioHiveTransaction`
  - **Interfaces** — `PortfolioCanonicalAsset`, `PortfolioQuoteFee`, `PortfolioQuoteApproval`,
    `PortfolioQuotePermit`, `PortfolioEvmTransaction`, `PortfolioHiveTransaction`, `PortfolioQuote`,
    `PortfolioQuoteRequestEcho`, `PortfolioAmountHintProvider`, `PortfolioAmountHintBlockedProvider`,
    `PortfolioAmountHintNextUnlock`, `PortfolioQuoteAmountHints`, `PortfolioQuoteResponse`,
    `PortfolioQuoteRequestBody`, `PortfolioChainDisplay`, `PortfolioAssetsResponse`,
    `PortfolioAvailableAssetsResponse`, `PortfolioFiatRampPaymentMethodGroup`, `PortfolioFiatRampPaymentMethod`,
    `PortfolioFiatRampOptions`, `PortfolioFiatRampCountry`, `PortfolioFiatRampCountriesResponse`,
    `PortfolioFiatRampLocale`, `PortfolioExecution`, `PortfolioHistoryItem`, `PortfolioHistoryResponse`,
    `PortfolioFeatureFlags`, `PortfolioFeaturesResponse`, `PortfolioSwapAmountRangeDetails`,
    `PortfolioApiErrorPayload`
  - **Types** — `PortfolioMode`, `PortfolioRouteType`, `PortfolioExecutionType`, `PortfolioQuoteKyc`,
    `PortfolioProviderId`, `PortfolioEcosystem`, `PortfolioDestinationOnlyEcosystem`,
    `PortfolioHiveTransferOperation`, `PortfolioHiveCustomJsonOperation`, `PortfolioHiveOperation`,
    `PortfolioQuoteTransaction`, `PortfolioAmountMissReason`, `PortfolioChainDisplayRecord`,
    `PortfolioTransactionStatus`, `PortfolioHistoryDisplayStatus`, `PortfolioFailureCode`,
    `PortfolioFailureAction`, `PortfolioFeatureState`
- Extension · [`portfolio-api.parser.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L47)
  - **Functions** — `isRecord`, `readString`, `readNullableString`, `readPaymentMethodId`, `readNullableNumber`,
    `readBoolean`, `readStringArray`, `readNullableEnum`, `readEnum`, `readRecord`, `parsePortfolioQuoteFee`,
    `parsePortfolioQuoteApproval`, `parsePortfolioQuotePermit`, `parsePortfolioCanonicalAsset`,
    `parsePortfolioEvmTransaction`, `parsePortfolioHiveTransferOperation`,
    `parsePortfolioHiveCustomJsonOperation`, `parsePortfolioHiveOperation`, `parsePortfolioHiveTransaction`,
    `parsePortfolioQuoteTransaction`, `parsePortfolioQuote`, `parsePortfolioQuoteRequestEcho`,
    `parsePortfolioAmountHintProvider`, `parsePortfolioAmountHintBlockedProvider`,
    `parsePortfolioAmountHintNextUnlock`, `parsePortfolioQuoteAmountHints`, `parsePortfolioQuoteResponse`,
    `parsePortfolioChainDisplay`, `parsePortfolioChainDisplayRecord`, `parsePortfolioAssetsResponse`,
    `parsePortfolioAvailableAssetsResponse`, `parsePortfolioFiatRampPaymentMethodGroup`,
    `parsePortfolioFiatRampPaymentMethod`, `parsePortfolioFiatRampOptions`, `parsePortfolioFiatRampCountry`,
    `parsePortfolioFiatRampCountriesResponse`, `parsePortfolioFiatRampLocale`, `parsePortfolioExecution`,
    `parsePortfolioHistoryItem`, `parsePortfolioHistoryResponse`, `readPortfolioFeatureState`,
    `parsePortfolioFeaturesResponse`
  - **Constants and other values** — `portfolioModes`, `portfolioRouteTypes`, `portfolioExecutionTypes`,
    `portfolioQuoteKycStatuses`, `portfolioTransactionStatuses`, `portfolioHistoryDisplayStatuses`,
    `portfolioFailureCodes`, `portfolioFailureActions`, `portfolioAmountMissReasons`,
    `portfolioAmountHintDirections`, `portfolioEcosystems`, `DEFAULT_PORTFOLIO_FEATURE_FLAGS`,
    `portfolioFeatureStates`, `PortfolioApiParser`
- Extension · [`portfolio-api.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L27)
  - **Functions** — `getPortfolioSectionFeatureState`, `resolveVisiblePortfolioSections`, `listAssets`,
    `getFeatures`, `listAvailableAssets`, `getQuotes`, `createExecution`, `markSubmitted`, `listHistory`
  - **Types** — `PortfolioLocalizedMessage`
  - **Classes** — `PortfolioApiError`
  - **Constants and other values** — `DEFAULT_PORTFOLIO_FEATURE_FLAGS`

#### Asset pickers and identity

- Extension · [`portfolio-api.parser.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L249)
  - **Functions** — `parsePortfolioCanonicalAsset`, `parsePortfolioAssetsResponse`,
    `parsePortfolioAvailableAssetsResponse`
- Extension · [`portfolio-flow.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-flow.utils.ts#L33)
  - **Functions** — `parsePortfolioEvmRowKey`, `getContractAddressFromAssetId`, `getChainSlugFromAssetId`,
    `getChainReferencesFromAsset`, `assetChainMatchesRow`, `isNativeCanonicalAsset`,
    `portfolioRowMatchesCanonicalAsset`, `resolvePortfolioRowToCanonicalAsset`,
    `resolvePortfolioRowToCanonicalAssetId`, `resolvePortfolioRowToSwapFromAssetId`,
    `buildPortfolioFromSelectOptions`, `buildCanonicalAssetSelectOptions`, `buildCanonicalAssetChainFilterValue`,
    `buildCanonicalAssetChainFilterOptions`, `buildQuickPortfolioChainFilterOptions`,
    `getCanonicalAssetPriceUsd`, `compareCanonicalAssetsByPriceUsd`, `sortCanonicalAssetsByPriceUsd`,
    `sortCanonicalAssetsByRank`, `matchesCanonicalAssetTextFilter`, `matchesCanonicalAssetChainFilter`,
    `isEligibleToAssetForFromAsset`, `filterToAssetsByFromAsset`, `filterCanonicalAssets`,
    `filterActionableSwapSourceAssets`, `resolveDefaultSwapFromSelectOptionValue`,
    `resolveRequestedSwapToAssetId`, `resolveSwapFromOptionAssetId`, `isSwapFromTokenReadyToSelect`
  - **Types** — `PortfolioFlowRow`, `PortfolioFlowSelectOption`, `ParsedPortfolioEvmRowKey`,
    `CanonicalAssetLookup`, `PortfolioAssetChainFilterOption`, `PortfolioSwapLastUsedAssets`
- Extension · [`portfolio-swap-catalog-cache.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-swap-catalog-cache.utils.ts#L13)
  - **Functions** — `parseSwapCatalogResponse`
  - **Interfaces** — `PortfolioSwapCatalogCachePayload`
- Extension · [`portfolio-api.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.interface.ts#L42)
  - **Interfaces** — `PortfolioCanonicalAsset`, `PortfolioAvailableAssetsResponse`
  - **Types** — `PortfolioChainDisplayRecord`

#### Shortcut payload

- Extension · [`portfolio-route.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/utils/portfolio-route.utils.ts#L7)
  - **Functions** — `openSwap`, `readSwapIncomingToken`
  - **Types** — `PortfolioSwapIncomingToken`
  - **Constants and other values** — `PORTFOLIO_SWAP_HASH`, `SWAP_INCOMING_SYMBOL_PARAM`,
    `SWAP_INCOMING_ECOSYSTEM_PARAM`, `SWAP_INCOMING_CHAIN_PARAM`, `SWAP_INCOMING_CONTRACT_PARAM`

#### Quote and recipient rules

- Extension · [`portfolio-api.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L85)
  - **Functions** — `canExecuteDeferredKeychainSwapQuote`, `canExecutePortfolioQuote`,
    `resolveExecutablePortfolioQuoteId`, `canFillPortfolioMinimumAmount`, `resolvePortfolioQuoteAmountHint`,
    `resolvePortfolioAmountQuoteError`, `resolvePortfolioQuoteStatusMessage`, `isPortfolioQuoteRequestAborted`,
    `resolvePortfolioSwapQuoteFetchErrorResult`, `shouldSchedulePortfolioSwapQuoteAutoRefresh`
  - **Types** — `PortfolioSwapQuoteFetchResult`
- Extension · [`portfolio-flow.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-flow.utils.ts#L211)
  - **Functions** — `resolvePortfolioQuoteFromAmountDecimals`, `formatPortfolioQuoteFromAmount`,
    `resolvePortfolioFlowAccountKindForAsset`, `resolvePortfolioRecipientFromAsset`,
    `requiresPortfolioRecipientAddressForMode`, `requiresPortfolioRecipientAddress`,
    `resolvePortfolioRecipientAddressKind`, `resolvePortfolioRecipientAccountKind`,
    `normalizePortfolioRecipientAddress`, `isValidPortfolioRecipientAddress`, `resolvePortfolioToAddress`,
    `resolvePortfolioQuotePlaceholderAddress`, `resolvePortfolioQuoteToAddress`
  - **Types** — `PortfolioRecipientAddressKind`, `PortfolioFlowAccountKind`
  - **Constants and other values** — `PORTFOLIO_RECIPIENT_OTHER_VALUE`
- Extension · [`portfolio-api.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.interface.ts#L143)
  - **Interfaces** — `PortfolioQuote`, `PortfolioQuoteRequestBody`, `PortfolioQuoteResponse`,
    `PortfolioQuoteAmountHints`, `PortfolioSwapAmountRangeDetails`
  - **Types** — `PortfolioAmountMissReason`

#### Swap approvals and preview

The approval and permit functions include live reads in the extension. Share the rules on inputs supplied by the caller and the transaction data builders.

- Extension · [`portfolio-evm-approval.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-evm-approval.utils.ts#L19)
  - **Functions** — `encodeApproveData`, `getRequiredApproval`, `buildApproveTransactionData`
  - **Types** — `PortfolioRequiredApproval`
- Extension · [`portfolio-evm-permit.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-evm-permit.utils.ts#L13)
  - **Functions** — `encodePermitApproveData`, `getRequiredPermit`, `buildPermitTransactionData`
  - **Types** — `PortfolioRequiredPermit`
  - **Constants and other values** — `Permit2Abi`
- Extension · [`evm-swap-preview.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-swap-preview.utils.ts#L3)
  - **Functions** — `toArgList`, `toBigIntValue`, `toAddress`, `readNamed`, `readInput`, `readAddressList`,
    `tokenLeg`, `nativeLeg`, `classifyV2`, `classifyV3Tuple`, `classifyV3Path`, `classifyDecodedSwap`
  - **Types** — `EvmSwapPreviewInput`, `EvmSwapAmountLeg`, `EvmSwapPreview`, `ClassifyDecodedSwapParams`
  - **Constants and other values** — `BUNDLED_METHODS`, `EvmSwapPreviewUtils`
- Extension · [`evm-swap-confirmation-balance.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/utils/evm-swap-confirmation-balance.utils.ts#L18)
  - **Functions** — `isNativeSwapTokenAddress`, `sumGasFees`, `resolvePortfolioSwapFromTokenInfo`,
    `resolveLiFiSwapFromTokenInfo`, `getEvmSwapConfirmationBalanceInfo`
- Extension · [`portfolio-api.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.interface.ts#L67)
  - **Interfaces** — `PortfolioQuoteApproval`, `PortfolioQuotePermit`, `PortfolioEvmTransaction`

#### Execution and activity mapping

- Extension · [`portfolio-api.parser.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L826)
  - **Functions** — `parsePortfolioExecution`, `parsePortfolioHistoryItem`, `parsePortfolioHistoryResponse`
- Extension · [`portfolio-history-display.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/ui/portfolio-history-display.utils.ts#L13)
  - **Functions** — `resolvePortfolioHistoryExplorerUrl`, `resolvePortfolioHistoryStatusLink`,
    `resolvePortfolioHistoryDisplayStatus`, `isPortfolioHistoryVerificationRequired`,
    `getPortfolioHistoryStatusKind`, `resolvePortfolioHistoryFailureCodeMessageKey`,
    `resolvePortfolioHistoryFailureActionMessageKey`, `resolvePortfolioHistoryStatusLabelKey`,
    `isCreatedOrExpiredHistoryStatus`, `resolvePortfolioHistoryDisplayToAmount`,
    `doesPortfolioHistoryItemMatchTextFilter`
  - **Types** — `PortfolioHistoryStatusKind`, `PortfolioHistoryStatusLinkKind`, `PortfolioHistoryStatusLink`,
    `PortfolioHistoryStatusInput`
  - **Constants and other values** — `COMPLETED_STATUSES`, `FAILED_STATUSES`, `VERIFICATION_REQUIRED_STATUS`,
    `CREATED_OR_EXPIRED_STATUSES`
- Extension · [`portfolio-history-pagination.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-history-pagination.utils.ts#L3)
  - **Functions** — `dedupePortfolioHistoryItems`, `mergePortfolioHistoryPageOne`, `appendPortfolioHistoryPage`
  - **Constants and other values** — `PortfolioHistoryPaginationUtils`
- Extension · [`portfolio-api.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.interface.ts#L5)
  - **Interfaces** — `PortfolioExecution`, `PortfolioHistoryItem`, `PortfolioHistoryResponse`
  - **Types** — `PortfolioExecutionType`, `PortfolioTransactionStatus`, `PortfolioHistoryDisplayStatus`,
    `PortfolioFailureCode`, `PortfolioFailureAction`

#### Overview and allocation

- Extension · [`portfolio-flow.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-flow.utils.ts#L33)
  - **Functions** — `getPortfolioRowAvailableBalance`, `getPortfolioRowUsdValue`,
    `hasPortfolioHiveEngineBalanceBreakdown`, `getPortfolioHiveEngineBalanceBreakdownItems`,
    `formatPortfolioHiveEngineBalanceBreakdown`, `formatPortfolioTokenBalance`, `formatPortfolioUsdValue`
  - **Types** — `PortfolioFlowRow`, `PortfolioHiveEngineBreakdownLabels`, `PortfolioHiveEngineBreakdownItem`
- Extension · [`portfolio-allocation.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-allocation.utils.ts#L3)
  - **Functions** — `isKnownUsdValue`, `buildPortfolioAllocation`, `formatPortfolioAllocationPercent`
  - **Types** — `PortfolioAllocationInput`, `PortfolioAllocationSlice`, `PortfolioAllocation`
  - **Constants and other values** — `ALLOCATION_COLORS`, `PortfolioAllocationUtils`

#### Fiat options and checkout

- Extension · [`portfolio-api.parser.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.parser.ts#L146)
  - **Functions** — `readPaymentMethodId`, `parsePortfolioFiatRampPaymentMethodGroup`,
    `parsePortfolioFiatRampPaymentMethod`, `parsePortfolioFiatRampOptions`, `parsePortfolioFiatRampCountry`,
    `parsePortfolioFiatRampCountriesResponse`, `parsePortfolioFiatRampLocale`
- Extension · [`portfolio-fiat-locale.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-fiat-locale.utils.ts#L9)
  - **Functions** — `getRegionCodeFromLocale`, `getFiatCurrencyForRegion`, `normalizePaymentMethodId`,
    `normalizePaymentMethodMessageKey`, `pickPreferredFiatCurrency`, `normalizeFiatCurrencyCode`
  - **Types** — `ResolvedFiatLocale`
  - **Constants and other values** — `REGION_TO_FIAT_CURRENCY`, `FIAT_CURRENCY_FLAG_REGION_OVERRIDES`,
    `FIAT_CURRENCY_TO_FLAG_REGION`, `DEFAULT_FIAT_CURRENCY`
- Extension · [`portfolio-api.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L123)
  - **Functions** — `resolveSafePortfolioExternalUrl`, `resolvePortfolioExecutionRedirectUrl`,
    `buildPortfolioExecutionRedirectTabUrl`, `resolvePortfolioCheckoutTabUrl`, `getFiatRampOptions`,
    `getFiatRampLocale`, `listFiatRampCountries`
- Extension · [`portfolio-api.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.interface.ts#L274)
  - **Interfaces** — `PortfolioFiatRampPaymentMethodGroup`, `PortfolioFiatRampPaymentMethod`,
    `PortfolioFiatRampOptions`, `PortfolioFiatRampCountry`, `PortfolioFiatRampCountriesResponse`,
    `PortfolioFiatRampLocale`

### Hive overlap declarations

#### Hive request payloads

- Extension · [`hive-request-validation.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/content-scripts/hive/web-interface/hive-request-validation.ts#L7)
  - **Functions** — `validateHiveRequest`
  - **Types** — `HiveRequestValidationResult`
- Extension · [`requests.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/requests.utils.ts#L7)
  - **Functions** — `getRequiredWifType`
  - **Constants and other values** — `anonymousRequests`
- Mobile · [`keychain.utils.tsx`](../../src/utils/keychain.utils.tsx#L97)
  - **Functions** — `validateRequest`, `getRequiredWifType`, `hasTransferInfo`, `isFilled`, `isBoolean`,
    `isFilledOrEmpty`, `isProposalIDs`, `isFilledDelegationMethod`, `isFilledDate`, `isFilledAmt`,
    `isFilledAmtSP`, `isFilledAmtSBD`, `isFilledWeight`, `isFilledCurrency`, `isFilledSavingsOperation`,
    `isFilledKey`, `isFilledKeys`, `isCustomOptions`, `countDecimals`
- Commons · [`keychain.ts`](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/interfaces/keychain.ts#L5)
  - **Types** — `CommonRequestParams`, `KeychainRequestData`, `KeychainRequest`, `RequestResponse`,
    `RequestSuccess`, `RequestError`, `RequestId`
  - **Enums** — `KeychainRequestTypes`, `KeychainKeyTypes`, `KeychainKeyTypesLC`

#### Hive and Hive Engine swaps

- Extension · [`swap-token.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/utils/swap-token.utils.ts#L16)
  - **Functions** — `getSwapTokenStartList`, `getEstimate`, `saveEstimate`, `processSwap`, `retrieveSwapHistory`,
    `cancelSwap`, `getServerStatus`, `getConfig`, `setAsInitiated`
  - **Constants and other values** — `SWAP_END_EXCLUDED_TOKENS`, `SwapTokenUtils`
- Mobile · [`swapToken.utils.ts`](../../src/utils/swapToken.utils.ts#L21)
  - **Functions** — `getSwapTokenStartList`, `getEstimate`, `saveEstimate`, `processSwap`, `retrieveSwapHistory`,
    `cancelSwap`, `getServerStatus`, `getConfig`, `setAsInitiated`
  - **Constants and other values** — `SwapTokenUtils`
- Commons · [`swap.interface.ts`](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/swaps/swap.interface.ts#L1)
  - **Interfaces** — `EstimateSwapStep`, `ISwap`, `IStepHistory`, `IStep`
  - **Enums** — `SwapStepType`, `Provider`, `SwapStatus`, `StepHistoryStatus`
- Commons · [`swap-api.interface.ts`](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/swaps/swap-api.interface.ts#L1)
  - **Interfaces** — `SwapApiResponse`, `SwapApiError`, `SwapApiErrorReason`
  - **Types** — `SwapApiResult`
- Commons · [`config.interface.ts`](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/swaps/config.interface.ts#L3)
  - **Interfaces** — `SwapServerConfig`, `SwapConfig`, `SwapExpirationConfig`, `SwapFeeConfig`,
    `SwapSlippageConfig`, `MarketPoolConfig`, `PublicConfig`, `IProvider`, `IConvertOptions`
  - **Types** — `IProviderItem`

#### Hive account QR compatibility

- Extension · [`exported-accounts-qr.component.tsx`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/hive/pages/app-container/settings/accounts/export-accounts/exported-accounts-qr/exported-accounts-qr.component.tsx#L16)
  - **Functions** — `exportAllAccountsQR`, `encode`
  - **Constants and other values** — `QR_CONTENT_PREFIX`
- Mobile · [`WalletQRScanner.tsx`](../../src/screens/hive/wallet/WalletQRScanner.tsx#L35)
  - **Functions** — `onSuccess`, `handleAddAccountsQR`
- Mobile · [`ExportQRAccounts.tsx`](../../src/screens/hive/drawer/accounts/ExportQRAccounts.tsx#L26)
  - **Functions** — `exportAllAccountsQR`, `encode`
  - **Constants and other values** — `QR_CONTENT_PREFIX`
- Mobile · [`account.utils.ts`](../../src/utils/account.utils.ts#L180)
  - **Functions** — `generateQRCode`, `generateQRCodeFromAccount`
  - **Constants and other values** — `AccountUtils`
- Mobile · [`linking.utils.ts`](../../src/utils/linking.utils.ts#L95)
  - **Functions** — `handleAddAccountQR`
- Mobile · [`accounts.ts`](../../src/actions/accounts.ts#L29)
  - **Functions** — `addAccount`
- Mobile · [`interfaces.ts`](../../src/actions/interfaces.ts#L158)
  - **Interfaces** — `AccountKeys`, `Account`

#### Hive valuation and history

Use the same valuation fixture in both wallets. For an account with 70 HIVE available and 30 HIVE in an open sell order, the total includes the value of 100 HIVE and the available balance is 70 HIVE. Cover an HBD sell order at the HBD price and an account with no open orders. Each app fetches the account’s open orders. [Extension open-order lookup](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/hive/utils/hive-internal-market.utils.ts#L5)

- Extension · [`hive-market.interface.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/interfaces/hive-market.interface.ts#L1)
  - **Interface** — `HiveInternalMarketLockedInOrders` supplies the separate HIVE and HBD amounts.
- Extension · [`account.utils.ts`](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/hive/utils/account.utils.ts#L483)
  - **Functions** — `getAccountValue`
- Mobile · [`price.utils.ts`](../../src/utils/price.utils.ts#L11)
  - **Functions** — `getAccountValue`
- Commons · [`history-filters.utils.ts`](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/history-filters.utils.ts#L3)
  - **Functions** — `makeBitMaskFilter`
  - **Constants and other values** — `operationOrders`, `HistoryFiltersUtils`
- Commons · [`format.utils.ts`](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/format.utils.ts#L29)
  - **Functions** — `toHP`, `fromHP`, `getUSDFromVests`, `toFormattedHP`
- Commons · [`export-transactions.utils.ts`](https://github.com/hive-keychain/hive-keychain-commons/blob/616f176/src/utils/export-transactions.utils.ts#L9)
  - **Functions** — `generateCSV`
  - **Interfaces** — `ExportTransactionOperation`
  - **Constants and other values** — `ExportTransactionsUtils`
