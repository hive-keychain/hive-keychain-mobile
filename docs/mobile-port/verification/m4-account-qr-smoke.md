# M4 account selector and QR smoke checklist

Run on a DEV Android or iOS build with at least one Hive account and one software EVM account (seed or imported). Ledger is out of scope.

## Account selector

- [ ] Open the same combined selector from Hive (including Hive-only) and from the EVM home.
- [ ] Opened sheet matches extension IA: search + Hive/EVM filters (when both chains), card rows, pinned **Add account** + **Export**.
- [ ] Search finds Hive names and EVM nicknames / address fragments (≥2 accounts).
- [ ] Hive / EVM filters toggle (tap again clears); only when both chains have accounts.
- [ ] Drag reorder persists after lock/unlock and restart.
- [ ] Hide a seed-derived EVM address; it leaves the selector and returns after Show.
- [ ] Rename an EVM account; the selector label updates.
- [ ] Gear on a Hive row opens Account Management for that account.
- [ ] Gear on an EVM row opens EVM Accounts manage.
- [ ] **Add account** opens the Hive/EVM chooser (pre-selects type from the current account); Hive methods stay in Accounts stack; EVM methods open EVM add with the chosen mode.
- [ ] **Export** uses the selected account’s chain (Hive → Hive QR, EVM → EVM QR).

## Extension → mobile QR

- [ ] In the extension, Seeds & Accounts → Export EVM accounts QR; acknowledge warnings.
- [ ] Scan each page on mobile; duplicates are skipped; new accounts appear.
- [ ] Interrupt after page 1; rescan remaining pages; existing labels stay unchanged.
- [ ] QR-imported seed can Discover / Add next and matches a manually restored seed after restart.

## Phone → phone QR

- [ ] Mobile Export EVM accounts (fresh auth) shows paged QRs when multiple software sources exist.
- [ ] Second phone scans pages; import toast shows imported / skipped counts.
- [ ] Existing Hive account QR export still scans on mobile.

## Regression

- [ ] Hive-only installs still unlock and use the combined selector (Add EVM reachable from footer).
- [ ] EVM-only installs unlock to Unlock (not Signup) after lock/restart.
