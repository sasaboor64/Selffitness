# Selffitness

A self-paced course that teaches adults to train by themselves. It is a static website: no accounts, no server and no
outside services. After the first visit it works offline, and progress stays in the browser.

## Run it

Needs Node 22.23.4 or newer.

```sh
npm install
npm run dev       # local site at http://localhost:4321
npm run build     # type check, then build to dist/
npm test          # unit and content tests
npx playwright install chromium   # once, before the first browser test
npm run e2e       # builds the site and tests it on a phone-sized screen
```

To host under a sub-path, set `SITE_BASE`, for example `SITE_BASE=/Selffitness/ npm run build`.

Every push to `main` that passes the tests is published to GitHub Pages.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/content/lessons` | Lessons, each with its outcome, quiz and gym task |
| `src/config/modules.ts` | The modules and their order |
| `src/content/exercises` | Exercise pages |
| `src/content.config.ts` | Rules every lesson and exercise must meet, or the build fails |
| `src/lib/progress` | The only code that reads or writes progress |
| `src/lib/progression.ts` | Decides what to lift next |
| `src/lib/figures.ts` | Body positions for the exercise drawings |
| `src/config/brand.ts`, `src/styles/tokens.css` | Name and colours |
| `integrations/offline.ts` | Writes the service worker that makes the site work offline |

## Rules for content

- Lesson file names, exercise file names, and question and task IDs are permanent. Saved progress depends on them.
- All words, programmes and images must be original.
- Lessons run from 500 to 800 words. A test checks this.

The service worker only runs in a built site, not in `npm run dev`.
