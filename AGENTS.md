# AGENTS.md – Dr Gree

## Architecture
- Static vanilla-JS single-page PWA. There is no framework, build step, backend or package.json. Netlify publishes `public/` (see `netlify.toml`).
- `public/index.html` is the shell: `#view` (screen outlet), the bottom tab bar, the mini timer pill, `#modalRoot` and `#toastRoot`.
- `public/data.js` (`window.DG_DATA`) holds the static content: the 9 exams with their sample topics, subjects, quotes, cat messages, milestones, streak badges, garden stages and routine steps.
- `public/app.js` holds the whole app in one IIFE, in this order: utils → state (load/normalize/save) → derived data → rewards → routine → sound/wake lock → notifications → timer engine → ticker → UI helpers (toast, modals) → router → `SCREENS.*` (each returns an HTML string) → celebration and note editor → `ACTIONS` (click delegation) → change/input/submit handlers → boot.
- `public/sw.js` precaches the app shell and the three Image CDN URLs, uses network-first for navigations (falling back to the cached `/`), and stale-while-revalidate for everything else.

## Conventions
- Hash routes are `#/home`, `#/exams`, `#/exam/<id>`, `#/timer[/start]`, `#/garden`, `#/rewards`, `#/notes[/<subject>]`, `#/routine`, `#/settings` and `#/more`.
- Interactivity uses `data-action="name"` (handled in `ACTIONS`), `data-go="#/route"`, `data-change`, `data-input` and `data-submit`. Do not add per-element listeners.
- Always `esc()` user content (notes, topic names) before putting it into HTML strings.
- State lives in localStorage under `drgree.v1`. When you add fields, add defaults in `defaultState()` and merge them in `normalize()` so existing users keep their data.
- Rewards (`S.rewards`) only ever increase, except through the explicit reset in Settings.
- The timer stores `endAt` timestamps rather than counting ticks. Completion is detected in `tick()`, which runs on an interval, on a setTimeout and on `visibilitychange`.
- Exam times come from `examStart` / `examEnd` in data.js, and all dates use the device's local time.
- Tone: gentle and encouraging. Never use harsh red error states or guilt messages.
- When you change any shell file, bump `VERSION` in `sw.js` so installed copies update.

## Assets
- `public/img/hero.png`, `celebrate.png` and `garden.png` are generated illustrations. Reference them with `img(file, width)`, which builds a `/.netlify/images` WebP URL. If you change the widths, update the precache list in `sw.js` to match.
- The icons (`icon-192`, `icon-512`, `icon-maskable-512`, `apple-touch-icon`, `favicon`) are plain PNGs used by the manifest.
