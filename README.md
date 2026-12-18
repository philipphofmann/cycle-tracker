# Ovavis

Ovavis is a private period tracker that runs as a web app on iPhone and Android. All data stays on your phone. The app has no account and no server, and it makes no network requests after it loads.
## Use it

1. Open the app in Safari on iPhone or in Chrome on Android.
2. Add it to the Home Screen. Data in the browser tab and in the Home Screen app are separate.
3. Save a backup file now and then in You. Your phone holds the only copy.

## Develop

1. Install Node and pnpm.
2. Run `pnpm install`.
3. Run `pnpm dev` and open the address it prints. Add `?demo` for fake data.

Run `pnpm check`, `pnpm test` and `pnpm build` before you push. AGENTS.md has the rules for code and design.

## License

Ovavis is free software under the GNU General Public License, version 3 or later. See LICENSE.

## Privacy

- The data is encrypted with WebCrypto in IndexedDB. An optional passphrase locks it.
- A Content Security Policy allows connections only to the app's own address.
- Predictions are estimates. They are not birth control.
