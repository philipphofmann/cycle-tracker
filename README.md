<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/ovavis_lockup_dark.svg">
    <img src="docs/brand/ovavis_lockup.svg" alt="Ovavis logo" width="360">
  </picture>
</p>

<h3 align="center">A private period tracker that keeps your data on your phone.</h3>

<p align="center">Track your cycle, predict your next period and see patterns in your history. No account, no server and no network requests after the app loads. Runs as a web app on iPhone and Android.</p>

<p align="center">
  <img alt="Version 0.1.0" src="https://img.shields.io/badge/version-0.1.0-1f1f23">
  <img alt="PWA for iPhone and Android" src="https://img.shields.io/badge/PWA-iPhone%20%7C%20Android-1f1f23">
  <img alt="Svelte 5" src="https://img.shields.io/badge/UI-Svelte%205-1f1f23?logo=svelte&amp;logoColor=ff3e00">
  <a href="LICENSE"><img alt="License GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-ff3d6e"></a>
  <img alt="No tracking" src="https://img.shields.io/badge/tracking-none-ff3d6e">
  <img alt="Status early development" src="https://img.shields.io/badge/status-early%20development-1f1f23">
</p>

<p align="center">
  <a href="https://ovavis.com">Website</a> ·
  <a href="https://app.ovavis.com">Open the app</a> ·
  <a href="docs/FEATURES.md">All features</a> ·
  <a href="docs/DEVELOPMENT.md">Development</a>
</p>

<p align="center">
  <a href="docs/screenshots/hero.webp"><img src="docs/screenshots/hero.webp" alt="Five Ovavis screens side by side. The Calendar, the log sheet, the Today ring in dark Aurora, Insights in light mode and Today in light Rosé" width="900"></a>
</p>

> **Predictions are estimates.** Ovavis is not birth control. Do not use it to avoid pregnancy.

Ovavis is an open source period tracker. It is a progressive web app, so it installs from the browser and needs no app store. It is written with Svelte 5, Vite and TypeScript. Your data lives encrypted on the device and never leaves it. All screenshots show demo mode with fake data.

## Contents

- [Home ring](#home-ring)
- [Logging](#logging)
- [Calendar](#calendar)
- [Insights](#insights)
- [Birth control and life stages](#birth-control-and-life-stages)
- [Make it yours](#make-it-yours)
- [Move in from another app](#move-in-from-another-app)
- [And more](#and-more)
- [Privacy and local data](#privacy-and-local-data)
- [Install](#install)
- [Development and demo mode](#development-and-demo-mode)
- [Deploy](#deploy)
- [FAQ](#faq)
- [Contributing](#contributing)
- [License](#license)

## Home ring

The Today screen shows a ring with your cycle day and your phase. Colors mark the period, the follicular phase, the fertile window, ovulation and the luteal phase. Drag along the ring or use the arrow keys to move through any day of the cycle, past or ahead. The day card below shows what you logged, or what the app predicts for that day. A tap on the phase opens a short explainer.

<table>
  <tr>
    <td width="33%"><a href="docs/screenshots/today.webp"><img src="docs/screenshots/today.webp" alt="The Today screen with the cycle ring on day 12 in the fertile window and a day card below" width="280"></a><br><sub>Today</sub></td>
    <td width="33%"><a href="docs/screenshots/today-future.webp"><img src="docs/screenshots/today-future.webp" alt="The Today screen with a future day selected on the ring and a Back to today button" width="280"></a><br><sub>A future day</sub></td>
    <td width="33%"><a href="docs/screenshots/explainer.webp"><img src="docs/screenshots/explainer.webp" alt="The explainer sheet for the fertile window with what many people notice" width="280"></a><br><sub>Phase explainer</sub></td>
  </tr>
</table>

## Logging

Tap Log today to open the log sheet. Pick a flow level and tap tags for pain, mood, energy, sleep, body, digestion and more. Pain and some body symptoms take an intensity of mild, moderate or severe. A temperature and a note go at the end of the sheet. Swipe sideways to move to the next or previous day. You choose which categories the sheet shows in You, Tracking options.

<p align="center">
  <a href="docs/screenshots/log.webp"><img src="docs/screenshots/log.webp" alt="The log sheet with flow levels and tags for pain, mood and energy and a Done button" width="320"></a>
</p>

## Calendar

The Calendar shows past and predicted days in color, 12 months ahead. Swipe between months. Hold a day for a short preview. Tap Edit period and drag across days to mark a period.

<table>
  <tr>
    <td width="50%"><a href="docs/screenshots/calendar.webp"><img src="docs/screenshots/calendar.webp" alt="The Calendar with colored days for period, fertile window and ovulation" width="300"></a><br><sub>Calendar</sub></td>
    <td width="50%"><a href="docs/screenshots/calendar-preview.webp"><img src="docs/screenshots/calendar-preview.webp" alt="The Calendar with a preview card for a day in the fertile window" width="300"></a><br><sub>Hold a day for a preview</sub></td>
  </tr>
</table>

## Insights

Insights show the average cycle and period length, how much your cycles vary and a history of each cycle. A chart of flow and pain shows the period days of your last six cycles. Cycle notes point out lengths outside the usual range. Symptom patterns, mood, energy and sleep by phase, a temperature chart, the next periods and an overview of everything you track fill the rest of the page.

<table>
  <tr>
    <td width="50%"><a href="docs/screenshots/insights.webp"><img src="docs/screenshots/insights.webp" alt="The Insights screen with average cycle length and a cycle history chart" width="300"></a><br><sub>Insights</sub></td>
    <td width="50%"><a href="docs/screenshots/flow.webp"><img src="docs/screenshots/flow.webp" alt="The Flow and pain chart with the period days of six cycles" width="300"></a><br><sub>Flow and pain</sub></td>
  </tr>
</table>

## Birth control and life stages

Choose a mode in You. Track is the default. Conceive adds a temperature chart and a fertile window estimate. Pregnancy shows the week, the due date and what to expect from week 4 to week 40. Perimenopause tracks irregular cycles and the symptoms that go with them.

You can also follow a birth control method. The pill has its own tracker. A hormonal or copper IUD, an implant, a ring, a patch or an injection gets a card on Today with the next step and an optional reminder. The text of the reminder stays neutral.

<p align="center">
  <a href="docs/screenshots/birth-control.webp"><img src="docs/screenshots/birth-control.webp" alt="The Today screen with a birth control card that reads Ring out in 11 days" width="320"></a>
</p>

## Make it yours

Light and dark follow the phone, or you pick one. Six backgrounds set the mood. They are Aurora, Rosé, Mint, Iris, Dusk and Night. A choice between glass pills and phase arcs changes the home ring. The app is available in English and German and follows the phone language.

<p align="center">
  <a href="docs/screenshots/you.webp"><img src="docs/screenshots/you.webp" alt="The You page with the Appearance and Background settings" width="320"></a>
</p>

<table>
  <tr>
    <td width="16%"><a href="docs/screenshots/bg-aurora-dark.webp"><img src="docs/screenshots/bg-aurora-dark.webp" alt="The Today screen with the Aurora background in dark mode"></a><br><sub>Aurora</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-rose-dark.webp"><img src="docs/screenshots/bg-rose-dark.webp" alt="The Today screen with the Rosé background in dark mode"></a><br><sub>Rosé</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-mint-dark.webp"><img src="docs/screenshots/bg-mint-dark.webp" alt="The Today screen with the Mint background in dark mode"></a><br><sub>Mint</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-iris-dark.webp"><img src="docs/screenshots/bg-iris-dark.webp" alt="The Today screen with the Iris background in dark mode"></a><br><sub>Iris</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-dusk-dark.webp"><img src="docs/screenshots/bg-dusk-dark.webp" alt="The Today screen with the Dusk background in dark mode"></a><br><sub>Dusk</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-night-dark.webp"><img src="docs/screenshots/bg-night-dark.webp" alt="The Today screen with the Night background in dark mode"></a><br><sub>Night</sub></td>
  </tr>
  <tr>
    <td width="16%"><a href="docs/screenshots/bg-aurora-light.webp"><img src="docs/screenshots/bg-aurora-light.webp" alt="The Today screen with the Aurora background in light mode"></a><br><sub>Aurora</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-rose-light.webp"><img src="docs/screenshots/bg-rose-light.webp" alt="The Today screen with the Rosé background in light mode"></a><br><sub>Rosé</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-mint-light.webp"><img src="docs/screenshots/bg-mint-light.webp" alt="The Today screen with the Mint background in light mode"></a><br><sub>Mint</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-iris-light.webp"><img src="docs/screenshots/bg-iris-light.webp" alt="The Today screen with the Iris background in light mode"></a><br><sub>Iris</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-dusk-light.webp"><img src="docs/screenshots/bg-dusk-light.webp" alt="The Today screen with the Dusk background in light mode"></a><br><sub>Dusk</sub></td>
    <td width="16%"><a href="docs/screenshots/bg-night-light.webp"><img src="docs/screenshots/bg-night-light.webp" alt="The Today screen with the Night background in light mode"></a><br><sub>Night</sub></td>
  </tr>
</table>

## Move in from another app

You do not need to start over. Export your data from Clue, Flo, drip or Mensinator and open the file in Ovavis. The guide in You lists the steps for each app. Ovavis opens the password protected ZIP from Clue directly. It also reads a CSV from any other app when the file has a date column and a flow or period column. The file stays on your phone.

<table>
  <tr>
    <td width="50%"><a href="docs/screenshots/import.webp"><img src="docs/screenshots/import.webp" alt="The import guide in You with the steps to export data from Clue" width="300"></a><br><sub>Import guide</sub></td>
    <td width="50%"><a href="docs/screenshots/welcome.webp"><img src="docs/screenshots/welcome.webp" alt="The welcome screen that says Your cycle stays with you" width="300"></a><br><sub>Welcome</sub></td>
  </tr>
</table>

## And more

| Feature | What it does |
|---|---|
| Phase explainers | Plain language notes for each phase. They say that every body is different. |
| Custom reminders | Your own title, time and weekdays. |
| Calendar export | Period and fertile window reminders as a calendar file. |
| Share a phase card | A card with today's phase and the days to the next period. It holds no other data. |
| Doctor report | A one page summary of your cycles, symptoms and notes. Print it or save it as PDF. |
| Tracking options | Choose from 20 categories. Some are off by default. |
| Lock | A passphrase or a passkey locks the data. |
| Backups | Export an encrypted backup, plain JSON or CSV. A reminder asks for a new backup. |
| Offline use | The app loads once and then works without a connection. |
| Gestures | Swipe days, scrub the cycle chart, hold a calendar day and drag to mark a period. |
| Accessibility | Large touch targets, visible focus rings and support for reduced motion. |

[docs/FEATURES.md](docs/FEATURES.md) describes every feature.

## Privacy and local data

- Your data stays on the device. There is no account and no server.
- The app makes no network requests after it loads. A Content Security Policy allows connections only to the app's own address.
- The data sits in IndexedDB, encrypted with WebCrypto. An optional passphrase or passkey locks it.
- The app has no analytics, no remote fonts and no CDN links.
- Backups are files that you keep. You can encrypt them with a passphrase.
- The phone holds the only copy. Save a backup now and then in You.

## Install

Ovavis runs in the browser at https://app.ovavis.com and installs to the Home Screen. Data in the browser tab and in the Home Screen app are separate. Install first and use only the Home Screen app.

### iPhone

1. Open https://app.ovavis.com in Safari.
2. Tap the Share button.
3. Tap Add to Home Screen.
4. Open Ovavis from the Home Screen.

### Android

1. Open https://app.ovavis.com in Chrome.
2. Tap the menu button with three dots.
3. Tap Install app or Add to Home screen.
4. Open Ovavis from the Home Screen.

### Build from source

1. Install Node and pnpm.
2. Clone the repository and open its folder.
3. Run `pnpm install`.
4. Run `pnpm dev` and open the address it prints.

## Development and demo mode

Run `pnpm dev` and add `?demo` to the address. The app then fills a separate database with fake data. It needs no setup.

- `?demo&view=calendar` opens a tab. The values are `today`, `calendar`, `insights` and `settings`.
- `?demo&log` opens the log sheet for today.
- `?demo&theme=light` picks light or dark. `?demo&bg=rose` picks a background.
- `?demo&mode=conceive` picks a mode. `?demo&ring=dots` picks the phase arcs. `?demo&pill` turns on the pill tracker.

Run `pnpm check`, `pnpm test` and `pnpm build` before you push. [AGENTS.md](AGENTS.md) has the rules for code and design. [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) has the demo flags, the screenshot script and the deploy steps.

### Project layout

- `src/lib/core` has dates, cycles, fertility, crypto, the vault and backups.
- `src/lib/state` has the app state. Views call its actions.
- `src/lib/views` has the Today, Calendar, Insights and You screens and the log sheet.
- `src/lib/ui` has the glass surface, the cycle ring, the tab bar and the themes.
- `src/lib/import` has the importers for Clue, Flo, drip, Mensinator and generic CSV.
- `src/lib/i18n` has the English text and the German translation.
- `src/lib/modes`, `pregnancy`, `contraception` and `pill` have the life stage modes and birth control.
- `src/lib/notify` and `share` have reminders, calendar export and the phase card.
- `public` has the icons and the favicon.
- `docs` has the feature list, the roadmap, the brand files and the screenshots.
- `website` has the project website at https://ovavis.com.

## Deploy

The app runs at https://app.ovavis.com on GitHub Pages. Every push to the branch `live` runs the checks, builds the app and publishes it, so the [Deployments page](https://github.com/philipphofmann/ovavis/deployments) shows which commit runs at the app address. The website runs at https://ovavis.com on Cloudflare Workers. [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#deploy) has the steps for the app, the test version and the website.

## FAQ

**Does Ovavis send my data anywhere?**
No. All data stays on your phone. The app has no account and no server.

**What happens if I lose my phone?**
Your phone holds the only copy. Export a backup in You now and then and keep the file somewhere safe. You can import it on a new phone.

**How can I check that the app runs this code?**
GitHub Actions builds the app from each commit and publishes it on GitHub Pages. The [Deployments page](https://github.com/philipphofmann/ovavis/deployments) links each live version to its commit and build log.

**Can I use Ovavis as birth control?**
No. Predictions are estimates and Ovavis cannot prevent pregnancy.

**Why is it a web app?**
It installs from the browser, so it needs no app store account. It runs on iPhone and Android.

**Why do I need the Home Screen app?**
Data in the browser tab and in the Home Screen app are separate. Add Ovavis to the Home Screen first and use only that copy.

**Can I bring my data from another app?**
Yes. Ovavis imports files from Clue, Flo, drip and Mensinator.

## Contributing

Open an issue before you start a larger change. Run the checks in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#checks) before you open a pull request. Never add code that sends data off the device.

## License

Ovavis is free software under the GNU General Public License, version 3 or later. See [LICENSE](LICENSE).

---

<p align="center"><sub>Predictions are estimates. Ovavis is not a medical device and not birth control.</sub></p>
