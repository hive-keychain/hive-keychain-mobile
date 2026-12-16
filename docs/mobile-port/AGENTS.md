# Mobile Port Agent Rules

Use these rules for work on the Hive Keychain mobile port. Read the [mobile master contract](../MASTER-CONTRACT.md), the [mobile repository guide](../../AGENTS.md), and the local guidance in each repository you touch. The [port plan](README.md) records product decisions and acceptance criteria.

## Before editing

- During planning, update the documents. Begin implementation when the user asks to start. Mark each new proposal or unresolved choice, and record the reason and milestone when a decision is made.
- Check the extension behavior, the mobile implementation, and any relevant backend contract before adding a parity claim. Record the branch or commit when it matters.
- Use Commons `main`, extension `dev`, and mobile `feat/evm` based on `dev`. Record the exact revisions used when M1 starts.
- Use the extension as the reference for account controls, EVM validation, approvals, events, transaction status, and supported dapp results and errors. Target the extension’s production EVM networks at launch. Document deliberate mobile differences and their reasons. [Parity guidance](README.md#evm-behavior-parity)
- **User-facing labels for shared flows must match the extension.** Copy the extension wording (and locale translations when available) for add-account, selector, and other parity screens. Do not invent alternate labels such as “Restore” when the extension says “Import from a seedphrase.”
- Finish the agreed Commons extraction in M1 before mobile feature development. Physical-device Hive-only startup comparison, Commons release, and consumer lockfile updates may be deferred while M2 proceeds against the local Commons checkout. The hosted website can proceed independently. The first public release targets all feasible extension EVM flows, including end-to-end swaps. Limit launch EVM dapp connectivity to Keychain’s in-app browser and use test dapps for provider verification. Mobile Ledger support is deferred. [Milestone dependencies](README.md#implementation-milestones)

## Share logic without changing behavior

- Use the [Commons inventory](COMMONS-INVENTORY.md) to identify the exact rule, source callers, and fixtures. Start with small extractions, switch the extension callers, and verify the packed exports with Webpack and Metro. Use shared test vectors for derivation, signing compatibility, and value encoding.
- Reuse existing mobile components and helpers. Consume the M1 exports as features land. Design genuinely new contracts, such as the EVM account QR format, with their features.
- Return stable message codes and typed arguments from Commons. Each client maps these to its own translation keys and argument format. Type the mapping against the shared codes. [Translation example](COMMONS-INVENTORY.md#translations-for-shared-code)
- Each app owns its navigation, lifecycle, protected storage, authorization, hardware transport, and fetch scheduling. Keep secrets and signing in the protected wallet context. Treat browser and deep-link inputs as untrusted.

## Accounts and recovery

- Preserve the existing Hive accounts, their order, and access to their keys. When one ecosystem loses its last account, check for remaining accounts in the other before applying the existing final-account reset.
- Match the extension’s Hive and EVM account controls, including selection, labels, visibility, ordering, and removal. Adapt the layout and gestures for touch. Support manual EVM import by private key or seed phrase. [Account controls](README.md#account-selector-and-management)
- Follow current mobile Hive behavior for encrypted storage, PIN and optional biometric unlock, PIN changes, and reset and reimport. Allow EVM seed restore offline. Save the first derived address locally and let the user retry balance and address discovery after reconnecting. [Onboarding and recovery](README.md#m2-build-mobile-navigation-and-secure-evm-onboarding)
- Require a fresh app PIN or biometric check for **each** reveal, copy, or export of a Hive or EVM private key or recovery phrase, including display of a credential-bearing QR. Complete the action only after successful verification. [Mobile wallet security](README.md#mobile-wallet-security)
- Support extension-to-phone and phone-to-phone account QR transfers. Transfer EVM recovery phrases for seed-derived accounts and private keys for individually imported accounts, with labels. Feed each credential into the same encrypted import path as manual entry. Keep order local and preserve Hive QR compatibility. Skip duplicate EVM addresses and preserve their existing labels. Use the Hive-style one-way Base64 transfer and warnings before showing the QR. [Account QR scope](README.md#account-import-and-qr-transfer)
- Ship custom-chain QR in the first public EVM release, after manual custom-chain setup. Use a distinct format, show the scanned settings in the manual review form, and validate the RPC chain ID before saving. [Network QR](README.md#custom-network-qr-import)

## Approvals and transaction recovery

- Follow current mobile Hive session behavior for both wallets. A valid prompt may survive switching apps. Explicit logout or process restart requires a new dapp request. Keep remembered approval within the scope allowed for that method.
- Bind each approval and reply to its requesting page, account, chain, and request lifetime. Keep signing outside the WebView. Prevent duplicate submissions and reconcile pending transactions after interruption, resume, or restart. [Browser and signing requirements](README.md#before-enabling-evm-dapps-and-swaps)
- Keep the account, chain, and requesting site visible during review. Test long content, large text, touch targets, backgrounding, and switching accounts or networks on both platforms. [Components to prototype](README.md#components-to-prototype)

## Wallet data and downloads

- Keep Hive-only startup fast. After unlock, show cached balances for the visible account and network, then refresh them progressively while the app is open. Preserve the last successful value on failure. Distinguish cached, indexing, offline, unavailable, and genuinely empty results. Fetch recent activity on demand while connected. [Balance refresh](README.md#wallet-balance-refresh)
- Load heavy data when its screen or action needs it. Bound page size, concurrent requests, retries, and cache growth where the client controls them. Measure transferred bytes, request counts, startup time, and peak memory. Registration and catchup capacity belong to the backend. On mobile, handle indexing and retry without blocking the wallet. Load size-limited NFT thumbnails for visible rows by default, offer Tap to load, and open originals and video on demand. [Download risks](README.md#download-and-request-volume)

## Portfolio and Swap

- Keep the existing Portfolio backend and API fixed. Adapt catalog loading, search, and execution tracking in the clients. Share portable parsing and business rules where the clients need them. Match the extension’s totals and loading states when prices or network data are missing.
- Preserve the extension’s overview, direct Swap, and asset-specific Swap entry points. The asset shortcut preselects the **To** asset. Keep the catalog inside the From and To pickers. [Platform routing](README.md#portfolio-and-swap-by-platform)
- Android uses native Portfolio, Swap, and Activity screens and the selected wallet account. iOS opens the [hosted website](PORTFOLIO-WEB.md) in Keychain’s in-app browser. The site connects like any other dapp and receives results in the originating tab. Both platforms use native review and signing.
- Verify Hive-only, EVM-only, and combined holdings on both clients. Either wallet type alone gives access to holdings, asset details, and eligible swaps. On the website, request a second connection only when the selected action needs it.
