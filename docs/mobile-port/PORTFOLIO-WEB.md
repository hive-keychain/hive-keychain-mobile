# External Portfolio and Swap Web Project

**Status** · Planning

Build Portfolio as an independent web project in the `portfolio-web` repository, with an overview, Swap, and Activity. Develop and verify it with the existing desktop Keychain extension and Portfolio APIs. The iOS app opens the site in Keychain’s in-app browser and routes signing through the native wallet. Android provides native Portfolio and Swap screens using the same backend. [Portfolio and Swap by platform](README.md#portfolio-and-swap-by-platform)

## Project responsibilities

| Component | Responsibility |
| --- | --- |
| Portfolio website | Responsive balances, assets, charts, swap pickers and quotes, and activity. Own the browser connection experience, the approved account selection, and resuming the same swap after the user returns. |
| Android Keychain | Own the native Portfolio, Swap, and Activity screens. Use the selected wallet account for quotes, native signing, submission reporting, and activity. Android can reuse portable frontend rules from Commons. |
| iOS Keychain | Open the hosted Portfolio overview and Swap page in the in-app browser. Handle account and signing requests through the standard dapp interfaces and return results to the originating tab. Keep wallet credentials, review, and signing in the native wallet. |
| Existing Portfolio backend | Treat the backend as a fixed dependency. Consume its current asset availability, quote, execution, and history APIs from the new frontend. |

The extension’s bundled `portfolio.html` loads the extension app root and uses its wallet state. Port the user-facing flows and reusable rules to the hosted client, with a wallet connection for account selection. [Extension Portfolio entry point](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/index.tsx) · [Portfolio backend](https://github.com/hive-keychain/portfolio/blob/757c8b9/README.md)

## Portfolio and Swap entry points

**Decided.** On iOS, follow the extension’s entry points in Keychain’s in-app browser. The wallet’s Portfolio action opens the overview, which includes navigation to Swap. The wallet home Swap action opens the Swap view directly. When an asset offers a Swap action, open the same view and preselect the asset in the To picker. Resolve the asset hint by ecosystem and use the chain and contract where applicable. Account selection comes through the standard dapp connection. [Extension Portfolio routing](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/multichain/utils/portfolio-route.utils.ts#L33) · [Extension asset shortcut](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/popup/evm/pages/home/evm-wallet-info-section/evm-wallet-info-section-actions.ts#L27)

## Connect Keychain

**Decided.** Connect Keychain follows the same account permission and signing flows as other dapps. The hosted site requests connection or a signed sign-in challenge through Keychain’s standard dapp interfaces. Use those interfaces with the existing extension and with the iOS in-app browser. Keychain displays the requesting site and handles account choice and signature approval with its normal prompts. Scope sharing to the site and the approved accounts, and allow changing the selection or disconnecting.

- **Hive.** Use the existing Hive Keychain bridge. The handshake detects Keychain. Use the normal message-signing request, such as `requestSignBuffer`, for a signed login challenge. [Mobile Hive dapp bridge](../../src/components/browser/bridges/HiveKeychainBridge.ts#L13)
- **EVM.** Use Keychain’s EIP-1193 provider and account permission flow, such as `eth_requestAccounts`. Use the supported message-signing request if the site needs a signed login challenge. [Extension EVM methods](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/background/evm/evm-methods/evm-methods.list.ts#L63)

The wallet can open Swap with a public asset hint, such as a token contract and chain. The website learns the user’s approved accounts through the dapp connection. Keep wallet addresses used for account selection, account lists, credentials, and signing payloads out of navigation URLs. [OWASP URL query exposure](https://community.owasp.org/vulnerabilities/Information_exposure_through_query_strings_in_url)

**Decided.** A Hive connection alone gives access to Hive holdings, asset details, and eligible swaps. An EVM connection alone gives the same access for EVM assets. When both are connected, Portfolio shows holdings from both. If the user declines a second connection, keep the first usable. Request the other connection only when the selected action needs its authorization. Verify all three cases with the desktop extension and the iOS browser.

## Portfolio and swap flows

A **quote** is the swap provider’s offer for a particular pair, amount, and destination. An **execution** is the record the client tracks once the user proceeds with that swap. A **transaction hash** identifies a broadcast transaction on its chain. The website needs to keep these related so that, after a user returns from native signing, it can show the status of the swap they just approved.

- Use a single-column balance view with the selected account, estimated value, a network filter, and holdings. Follow the extension’s total and allocation for the filtered holdings. Use a dash for unknown prices and values. Show loading progress and identify networks that fail to load. Put charts and balance breakdowns in token details. Give Swap and Activity their own views. Adapt the extension’s sidebar and hover interactions for touch. [Extension Portfolio balances](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/ui/portfolio-balances-section.component.tsx#L193)
- Keep asset discovery and selection in the Swap page’s From and To pickers. Start the source picker with eligible holdings of the connected account. Let the user select or enter a destination as the route permits. Load the existing catalog on demand, share the cache across pickers, and search and limit rendered results in the frontend. Use the live quote to determine whether a route is available. [Swap catalog performance](README.md#swap-catalog-performance) · [Swap API](https://github.com/hive-keychain/portfolio/blob/757c8b9/docs/API.md#recommended-frontend-picker-flow-swap)
- Treat account sharing and swap approval as separate steps. Bind the request to the requesting origin, tab, session, selected account, chain, and quote. Show the actual destination, amount, and fees in Keychain before signing. Return to the originating tab with the same execution and its status. Cover approval, cancellation, expiration, tab navigation, app suspension, and retry.
- Let the website own the execution using the existing API. Its API client retains the installation token, requests signing through the standard wallet interface, and submits the transaction hash after Keychain broadcasts. Reconcile the execution using the existing history flow. [Execution lifecycle](https://github.com/hive-keychain/portfolio/blob/757c8b9/docs/API.md#post-executions) · [Execution authentication](https://github.com/hive-keychain/portfolio/blob/757c8b9/docs/API.md#authentication)
- **Test loss of site data after broadcast.** Keychain’s browser can clear site storage and reload the page. The existing Portfolio client sends its installation token when reporting the transaction hash and requesting history. Clear site data after broadcast and before the website reports the hash. Reconnect and verify which execution details the current API can recover. If provider status cannot be recovered, direct the user to the sending account’s wallet activity to check the transaction. Reopening Swap must never resubmit the payment. [Mobile clear-data action](../../src/screens/hive/wallet/BottomNavigation.component.tsx#L141) · [Site storage cleanup](../../src/components/browser/bridges/ClearWebViewSiteData.ts#L4) · [Portfolio submission and history client](https://github.com/hive-keychain/hive-keychain-extension/blob/8f7ba09b0/src/portfolio/portfolio-api.utils.ts#L665)

## Acceptance scenarios

Use the desktop extension for W1 and repeat these cases in the iOS browser for M8. Android follows the same portfolio and route expectations using its selected accounts and native screens.

| Starting point | Action | Expected result |
| --- | --- | --- |
| Only Hive is available or approved | Open Portfolio, inspect a Hive or Hive Engine holding, then open Swap. | Holdings and details work with Hive alone. Show routes eligible for those assets. |
| Only EVM is available or approved | Open an EVM asset and its Swap shortcut. | Holdings and details work with EVM alone. The correct asset and chain appear in the To picker, even if another chain uses the same token symbol. |
| Both ecosystems are available | Open the overview and change the selection or network filter. | The overview can show both ecosystems. Its filters, details, and quote inputs follow the current selection. |
| One connection is already approved on the site | Decline or dismiss a request to add the other connection. | The approved connection, its holdings, and its eligible routes remain usable. Ask again only for an action that needs the other authorization. |
| The user has a quote | Reject signing, or let the quote expire before review. | Rejection leaves the swap unsubmitted. An expired quote must be refreshed and its current terms reviewed before signing. |
| A transaction has been broadcast | Background the app, reopen the tab, or interrupt delivery of the hash. | Resume the same execution where recoverable. Check wallet activity if the site can no longer recover provider status. Reopening or retrying never signs a second payment. |

## Implementation milestones

1. **Standalone website.** Schedule this work independently of native mobile development. Build the overview, Swap, and Activity views. Verify the existing API, account connection, native signing, and a small same-chain EVM swap through to status with the desktop extension. Hand off the finished frontend to the Keychain team for production hosting. [Web milestone W1](README.md#w1-build-the-standalone-portfolio-and-swap-website)
2. **iOS integration.** Once the website and iOS dapp provider are ready, verify Portfolio navigation, direct Swap, and asset preselection in Keychain’s browser. Verify Hive and EVM connection and signing, and check updates on account change or disconnect. Prove a swap through native review to status in the original tab, including rejection, expiry, and interruption. [Mobile milestone M8](README.md#m8-integrate-portfolio-and-prove-the-first-mobile-swap)
3. **iOS launch coverage.** Verify the feasible extension flows in the hosted pages and Swap pickers on iOS. Measure first-open bytes and time to usable balances and search results on an iPhone. [Mobile milestone M11](README.md#m11-close-extension-parity-gaps-and-finish-platform-checks)

## Open decisions

W1 can verify the first swap route with the desktop extension. During M8, repeat the connection and recovery checks on an iPhone. The [port decision list](README.md#open-decisions) tracks dependencies for both mobile platforms.

- The Keychain team confirms the production domain when it hosts the finished frontend. `portfolio.hive-keychain.com` is the leading candidate. Verify API access from the final address before release.
- Confirm the standard Hive and EVM requests the site needs and how it links wallet results to the correct execution after native review.
- Set frontend catalog performance targets. When W1 runs, select a network, token pair, and provider for the first same-chain EVM swap.
