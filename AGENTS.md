# Working on this app

This is a private cycle tracker as a PWA. All data stays on the device. The app is called Ovavis. The name lives in src/lib/brand.ts, index.html and vite.config.ts.

## Rules

1. Use pnpm. Never run npm or npx. Use `pnpm dlx` for one-off tools.
2. Never add code that sends data off the device. Do not add analytics, CDN links, remote fonts or fetch calls to other hosts.
3. Do not change the CSP in index.html.
4. Keep all data access in src/lib/state/app.svelte.ts. Views call its actions. Views never touch the vault.
5. Store days as "YYYY-MM-DD" strings. Use src/lib/core/dates.ts for all date math.
6. Use Svelte 5 runes. Do not use Svelte stores or legacy syntax.
7. Edit only the files your task names. Report needed changes to other files instead.

## Design

- Read src/app.css for tokens. Use the CSS variables. Do not add new base colors.
- The app has light and dark mode and six backgrounds. Never hard-code white or dark colors. Use the theme tokens, and the darker -t phase colors for text and thin lines.
- Phase colors: --bloom period, --mint follicular, --iris fertile, --pearl ovulation, --apricot luteal.
- Use src/lib/ui/Glass.svelte for every raised surface. Use `strong` for sheets and bars.
- Type: Geist Variable for everything. Use the "display" class for big numbers (weight 300) and headlines (weight 600 to 650).
- Write labels in sentence case. Do not use all caps labels. Do not add arrows to button text.
- Buttons say what they do, for example "Save day" and "Export backup".
- The fixed tab bar covers the bottom 100 px. main has the padding for it.
- Touch targets are at least 44 px. Visible focus rings come from app.css.
- Respect prefers-reduced-motion. Use motion only to answer a user action.

## Release

New work goes to main and to the test version with `pnpm run deploy:test`. Release the app with `git push origin main:live` only after the user agrees. GitHub Pages then publishes app.ovavis.com.

## Checks

Run `pnpm check`, `pnpm test` and `pnpm build`. All must pass.

## Screenshots

Several agents work at the same time. Each agent uses its own build folder and port.

1. Run `pnpm vite build --outDir dist-<you>`.
2. Start `pnpm vite preview --outDir dist-<you> --port <your port> --strictPort` in the background once.
3. Run `BASE=http://localhost:<your port>/ node scripts/shot.mjs "demo&view=calendar" out.png webkit`. The query `demo` seeds fake data in a separate database. `view=` opens a tab: today, calendar, insights, settings. `log` opens the log sheet for today.
4. Look at the PNG. Check webkit and chromium. The script prints requests to other hosts. That list must be "none".
