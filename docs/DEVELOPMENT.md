# Development notes

## Run from source

1. Install Node and pnpm.
2. Run `pnpm install`.
3. Run `pnpm dev` and open the address it prints.

The app is a Svelte 5 project with Vite and TypeScript. It uses runes and no Svelte stores. [AGENTS.md](../AGENTS.md) has the rules for code and design.

## Demo mode

Add `?demo` to the address. The app then uses a separate database named cycle-app-demo and fills it with fake data. Add more flags with `&`.

| Flag | Effect |
|---|---|
| `view=today`, `view=calendar`, `view=insights`, `view=settings` | Opens a tab. |
| `log` | Opens the log sheet for today. |
| `theme=auto`, `theme=light`, `theme=dark` | Sets the appearance. |
| `bg=aurora`, `bg=rose`, `bg=mint`, `bg=iris`, `bg=dusk`, `bg=night` | Sets the background. |
| `mode=conceive`, `mode=pregnancy`, `mode=perimenopause` | Sets the mode. Pregnancy also sets a last period date. |
| `ring=dots` | Uses the phase arcs. The default is glass pills. |
| `pill` | Turns on the pill tracker with a 21+7 pack. |

Without `?demo` the app opens the real database and shows the welcome screen on a first start. A new browser profile always starts empty.

## Checks

Run these before you push.

1. `pnpm check` runs svelte-check.
2. `pnpm test` runs the Vitest unit tests.
3. `pnpm build` builds the app and the service worker.

GitHub Actions runs the same three commands on every push to main and on every pull request.

## Screenshots

The images in docs/screenshots come from demo mode at 393 by 852 pixels with device scale 3. That is the size of a Home Screen app on an iPhone.

1. Run `pnpm vite build --outDir dist-shots`.
2. Start `pnpm vite preview --outDir dist-shots --port 4356 --strictPort` in the background.
3. Run `BASE=http://localhost:4356/ node scripts/shot.mjs "demo&view=calendar" out.png chromium`.
4. Check that the script prints "none" for requests to other hosts.

Each shot uses these queries.

- today, calendar, insights and you use `?demo` with `view=`.
- log uses `?demo&log`.
- today-future focuses the ring slider and presses the right arrow nine times.
- explainer clicks About this phase.
- flow scrolls to the Flow and pain heading in Insights.
- calendar-preview sends a context menu event to a day.
- birth-control sets a vaginal ring in You, Birth control and returns to Today.
- import opens Restore or import and the Clue guide in You.
- welcome opens the app with no demo flag in a fresh browser profile.
- bg-<name>-dark and bg-<name>-light use `?demo&theme=dark&bg=<name>` or `theme=light`. Set the browser color scheme to match.
- hero is five of these shots, placed with offsets on a soft gray background, with rounded corners and a shadow, made with ImageMagick.

Save each shot as PNG and as WebP with `cwebp -q 84`. Keep each WebP under 250 KB. Delete the build folder when you are done.

## Deploy

The app runs at https://app.ovavis.com on GitHub Pages. The workflow `.github/workflows/pages.yml` runs the checks, builds the app and publishes it on every push to the branch `live`. New work goes to main and to the test version first. Release it with `git push origin main:live`. Anyone can open the Actions tab or the Deployments page on GitHub and see which commit runs at the app address.

The website runs at https://ovavis.com on Cloudflare Workers.

1. Log in once with `pnpm dlx wrangler login`.
2. Run `pnpm install` in `website/` once. Then run `pnpm run deploy` in `website/` to build and upload the website.

### Test version

`pnpm run deploy:test` runs the checks, builds the app and uploads it to https://test.ovavis.com on Cloudflare Workers. The test version has its own storage and a badge, so real data stays out of it. New features go there first.

## Project layout

- `src/App.svelte` is the shell. It reads the demo flags and mounts the views.
- `src/lib/state/app.svelte.ts` holds all data access. Views call its actions and never touch the vault.
- `src/lib/core` has date math, cycles, fertility, crypto, the vault, passkeys and backups. Days are "YYYY-MM-DD" strings and `dates.ts` does all date math.
- `src/lib/views` has Today, Calendar, Insights, You, Welcome, Unlock and the log sheet.
- `src/lib/ui` has Glass, the cycle ring, the tab bar, the aurora, the themes and the backgrounds.
- `src/lib/home`, `gestures`, `calendar`, `phases` and `trends` have logic and parts of the screens.
- `src/lib/forecast`, `health`, `patterns` and `overview` have the insight cards.
- `src/lib/modes`, `pregnancy`, `contraception` and `pill` have the modes and birth control.
- `src/lib/import` has the importers and the import guide.
- `src/lib/notify` and `src/lib/share` have reminders, calendar export and the phase card.
- `src/lib/report` has the doctor report.
- `src/lib/i18n` has the English text and the German translation in `de/`.
- `src/sw.ts` is the service worker.
- `public` has the icons, the favicon and the security headers.
- `scripts` has `shot.mjs` for screenshots and `offline.mjs`.
- `docs` has the feature list, the roadmap, the brand files and the screenshots.
- `website` has the Astro project for https://ovavis.com.
