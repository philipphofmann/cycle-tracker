# Features

This file lists what Ovavis does, grouped by area. The [README](../README.md) has the short overview. [ROADMAP.md](ROADMAP.md) lists what is shipped, planned or ruled out.

## Today

- A ring with the cycle day, the phase and the days to the next period. Colors mark the period, the follicular phase, the fertile window, ovulation and the luteal phase.
- Drag along the ring to see any day of the cycle. On a keyboard, focus the ring and use the arrow keys. A Back to today button returns you.
- A week strip above the ring selects a day. A swipe on the day card moves to the next or previous day.
- A day card shows what you logged. For a day with no log it shows the phase, the fertility chance and the symptoms that are likely in that phase.
- A Coming up card lists symptoms that your history predicts for the next days.
- Phase explainers. A tap on the phase or About this phase opens a sheet with what happens in your body and what many people notice.
- Two ring styles. Glass pills show one pill for each day. Phase arcs show colored arcs.
- A note that asks for a backup when the last one is old.

## Logging

- A log sheet for each day with flow levels none, spotting, light, medium and heavy.
- Tags in categories with their own line icons. The default categories are pain, mood, energy, sleep, body, digestion, discharge, sex and drive, tests, pills and meds, activity and perimenopause.
- Optional categories are period products, skin, mind, ailment, sleep duration, supplements, vulva and vagina, and urine. They are hidden until you turn them on.
- Intensity of mild, moderate or severe for pain and some body symptoms. The intensity is stored for each tag.
- Custom tags. Add tag in a category creates your own.
- Basal body temperature in °C and a free text note for each day.
- Swipe sideways in the sheet to move to the next or previous day.
- Tracking options in You choose which categories the sheet shows.

## Calendar

- Months with colors for period days, predicted days, the fertile window and ovulation, and markers for notes. The view reaches 12 months ahead.
- Swipe between months.
- Hold a day, or right click it, to open a preview card with its log or its prediction.
- Edit period lets you drag across days to mark or clear period days.
- Tap a day to open the log sheet.

## Insights

- Summary cards with the average cycle length, the average period length, the variation and the number of cycles counted.
- A cycle history chart with one bar for each cycle. Tap or drag across it for options. You can leave out a cycle that is not typical, for example after illness. Predictions then ignore it.
- Flow and pain. A grid of the period days of the last six cycles with flow shown as color and pain as dots.
- Cycle notes. Plain remarks when cycle lengths or period lengths fall outside the usual range. They do not diagnose.
- Symptom patterns. Which symptoms show on which cycle day, with how many cycles they appeared in.
- Mood, energy and sleep by phase.
- A temperature chart with period days shaded.
- Next periods. A forecast of the next cycles.
- Everything you track. A list of the tags you used in each category.

## Modes

- Track is the default.
- Conceive adds a fertile window and ovulation estimate. With temperature readings, Ovavis looks for a thermal shift and marks the likely ovulation day.
- Pregnancy asks for the first day of your last period. It shows the week, the due date and a page for each week from 4 to 40 with size, development and common experiences.
- Perimenopause tracks irregular cycles and related symptoms.

## Birth control

- A pill tracker with common packs such as 21 days plus 7 days off. It shows the next step on Today and asks for a mark when you have not marked a day.
- Other methods are the hormonal IUD, the copper IUD, the implant, the vaginal ring, the patch and the injection. Each one has a card on Today with the next step, for example the day to take out the ring or to get the next injection.
- An optional reminder for the next step. Its text stays neutral.
- Predictions are estimates and Ovavis does not replace medical advice. Check the leaflet of your product.

## Reminders and sharing

- A period reminder a set number of days before the predicted start. Browsers differ in what they allow, so Ovavis also shows an in-app banner.
- Custom reminders with your own title, time and weekdays.
- Calendar reminders. Export upcoming periods and optional fertile windows as a calendar file. A new export replaces the old one after you import it.
- Share a phase card as an image. It shows today's phase, the cycle day and the days to the next period and holds no other data.
- A doctor report. A one page summary of your cycles, symptoms and notes that you print or save as PDF.

## Make it yours

- Appearance. Automatic follows the phone. Light mode and Dark mode set the look yourself.
- Six backgrounds. Aurora, Rosé, Mint, Iris, Dusk and Night. Each one has a dark and a light variant.
- Languages. English and German. Automatic follows the phone language.
- Cycle length and period length that Ovavis uses until you have two full cycles.
- A switch to hide the fertile window and ovulation.

## Import and export

- Import guides for Clue, Flo, drip and Mensinator with the steps to export from each app.
- The Clue ZIP opens directly. Type the password that Clue shows and Ovavis reads the file on your phone.
- A generic CSV import for any app with a date column and a flow or period column.
- Restore from an Ovavis backup.
- Export an encrypted backup, plain JSON or CSV.
- A backup reminder that asks after a set number of days.

## Privacy and security

- All data stays on the device. There is no account and no server.
- The app makes no network requests after it loads. A Content Security Policy allows connections only to the app's own address.
- Data sits in IndexedDB, encrypted with WebCrypto.
- A passphrase locks the data. A passkey can unlock it. Lock now locks the app at once.
- Request persistent storage so the browser keeps the data.
- Delete all data wipes the device after you type a confirmation word.
- The test version at https://test.ovavis.com has its own storage and a visible badge.

## App and platform

- A progressive web app. It installs to the Home Screen on iPhone and Android.
- The app loads once and then works offline. A service worker keeps the files. When a new version is ready, a banner offers Update now.
- Touch targets of at least 44 px, visible focus rings, support for reduced motion and a screen reader label on the ring.
- Gestures for the log sheet, the day card, the calendar and the insights chart.

## What Ovavis does not do

- Live partner sharing, community features and sync need a server.
- Wearables and Apple Health need a native app.
- It makes no birth control claims.
