# PLAN

Open work and settled rules only. Keep it lean: see `CLAUDE.md` → Plan hygiene.

## Now
- Branch `dev`. Revamp plan settled 2026-12-26. Doing: stage 0. Next: logo and design (stage 3 and Rename step 2), signed off before any revamp build. The maintainer's portfolio comes first.
- No Opus content agents and no question writing until the maintainer restarts them (needed for stage 2).
- Unchecked: analytics event properties and `practice_*` / `flashcard_session_finish` in PostHog; `dead-clicks-autocapture.js` is blocked by filename.
- Awaiting maintainer: Search Console and Rich Results checks; card-validator check; one Anki import; wordmark redraw; PostHog weekly email, past-post annotations, starter dashboard. Tags `v1-archive`, `v1-site-archive`, `archive/improvements`.

## Goal
Interview Q&A for any software engineer — language → spec/engine → runtimes → frontend, backend, infrastructure, practice. Not introductory.
Each question: interview answer first, then mechanism, edge cases, exercises. A topic reads in order like a book.
The revamp: help a reader say a good answer aloud, survive the follow-ups, and come back.
Non-goals: paid AI. A backend only for progress sync (Later, below).

Working if, 90 days after release (proposed): 3 chapters published, Google clicks rising in Search Console, 10 people a week practising at least one question.

## Decisions
| Date | Decision |
|---|---|
| 2026-12-25 | No full-stack rewrite; content stays in files. The revamp covers design, name, and content correction and update |
| 2026-12-26 | Audience stays all software engineers |
| 2026-12-26 | The design is built on the thread: short answer, deeper levels in place, then the follow-up questions |
| 2026-12-26 | Publish chapter by chapter |
| 2026-12-26 | No new topics until published chapters reach readers |
| 2026-12-26 | Rename with a new logo, shipped in the same release as the new design; the web address stays |
| 2026-12-26 | New name: Whyfloor. Shipped with the new design; until then the site stays isobath |
| 2026-12-26 | Changelog and roadmap stay |
| 2026-12-26 | The logo and the design are finalised before any revamp building starts |
| 2026-12-26 | Progress sync later; comments and reactions stay on giscus |

## Rules (settled — change only on maintainer request)
- R1 Content lives in the repo; contributions via PR. The app is client-only and reads generated JSON.
- R2 One `.md` per question: frontmatter (meta + `tldr`) + fixed `##` sections. Path = id + order: `content/<topic>/<NN-chapter>/<NNN-slug>.md`, numbered in steps of 10.
- R3 Never hand-write derivable data (id, topic, chapter, counts) — generate it.
- R4 Every topic and chapter folder has a README: scope, sub-topics, sources, question list, status line. Questions exist as `status: planned` stubs before writing.
- R6 Research before writing. Primary sources (ECMAScript spec, TC39, MDN, engine blogs, official docs) go in `sources`. Coverage is checked against YDKJS / javascript.info / spec tables of contents — titles only, never copy text.
- R7 App is self-contained in `app/`: Vite, React 19, TypeScript, Tailwind 4, shadcn/ui, React Router; Markdown + Shiki compiled at build.
- R8 Flashcards are separate: `content/flashcards/<topic>.yaml`. A build ships a card only when its `question` has a page (draft or published).
- R9 npm; scripts run on Node 24 native TypeScript.
- R11 Coverage lives in READMEs: each chapter sub-topic points to its questions or ends `→ —` (gap); topic READMEs list areas with no chapter under **Not yet mapped**. New content goes through `templates/README.md` → Adding content.
- R12 One topic per subject, grouped into tracks; each topic README has a `> **Track:**` line directly above its status line. A topic with no chapters keeps its planned structure in **Not yet mapped**. Track membership: `templates/README.md` → README status lines.
- R13 Brand: **isobath, by Sachin Maurya**, "engineering interviews, in depth". Wordmark = "isobath" with a contour ring as its "o"; the favicon is that ring; topic covers are generated from slug + data (`app/src/geometry/contours.ts`); depth scale = `--depth-1..4`. Type: Geist, Geist Mono, Newsreader (SIL OFL); accent #2F4FD8 / #9DAEF7; prose column 720px. Originals only. Name, mark and tagline are replaced by the Rename section; type, colour and layout may change with the stage 3 sign-off.
- R14 Hosting: Vercel, host `learn.sachinmaurya.com`, production from `main`. Project root = repo root (Vercel's Root Directory can't reach `../content`); `vercel.json` builds `app/`, sets `cleanUrls`, rewrites unknown paths to `/app-shell` (with `cleanUrls`, the `.html` destination is 308-redirected and 404s) and redirects `/portfolio`. The old GitHub Pages site is retired.
- R15 Data: `manifest.json` + `topics/<slug>/{index,search,flashcards}.json`; a topic's shard loads on demand, never one big file.
- R16 Licence: code MIT (`LICENSE`); questions and flashcards in `content/` CC BY-NC-SA 4.0 (`content/LICENSE`).
- R17 Paths: `content/paths/<role>.yaml` (ordered `<topic>` or `<topic>/<chapter>` entries with a one-line `why`, unique `order`, optional `start` question), validated by `content:check`; format in `templates/README.md` → Paths.
- R18 Progress backup: JSON `isobath-progress` v1; import merges and never carries HTML; max 20 new flashcards per session.
- R19 Prerender: every content page ships as `dist/<path>.html` and hydrates; no module touches `window`/`document`/`localStorage` at import time; browser-only state renders neutral on the server; unknown paths fall back to `app-shell.html`.
- R20 Freshness: stale = verified 12+ months before the build month; labels Draft/Reviewed/Legacy come from `status` and `legacy`; `Covers` is authored in topic READMEs directly above Track; the changelog lists published questions only.
- R21 Content accuracy work (writing questions, audits) runs on Opus; Sonnet only for mechanical work such as flashcards from finished text.
- R22 JS examples with `// →` run in CI (`examples:check`, spec `docs/superpowers/specs/2026-11-05-example-runner-design.md`); fence meta `script`/`no-run`; a new example must pass or say why it can't.
- R23 Colour has one source: `src/theme/palette.ts`; never hard-code a colour elsewhere. Users pick a hue only; lightness is fixed so contrast holds.
- R24 Publish chapter by chapter: a chapter goes `published` after the maintainer has read it and given an OK. Unreviewed questions stay `draft`. The dev.to post's "everything is Draft" paragraph changes with the first chapter.

## Stages

### 0 — Safety and repo hygiene
- [ ] `npm audit fix`; move `shadcn` to dev dependencies: 0 critical, gate green
- [ ] Protect `main` (CI must pass); turn on Dependabot alerts; pin third-party actions to a commit (maintainer OK for GitHub settings)
- [ ] One instruction file: commit or ignore `AGENTS.md`, `.codex/`, `.agents/`
- [ ] ESLint complexity limit 10 → 8, or record why 10
- [ ] Search Console verified, sitemap submitted (maintainer)
- [ ] Answer issue 8; close issue 9 after a clean link run

### 1 — Fix what readers hit now (current design)
- [ ] Phone header reaches Paths and Practice
- [ ] Consent banner smaller, or gone with cookieless counting
- [ ] "20 new cards today" instead of the total count of new cards
- [ ] No sideways scroll at 320 px with large text on home and roadmap
- [ ] Practice saves "shaky" questions in the browser and brings them back (add to the backup without breaking v1)
- [ ] Stable card ids in `anki.txt`: add a GUID column (check Anki's text-import docs first) keyed to the card
- [ ] `anki_download` analytics event, topic slug as a property

### 2 — Content correction and update (runs alongside later stages)
- [ ] Pilot: check the 8 questions of "How JavaScript runs" against sources; record errors and review minutes (Opus)
- [ ] Maintainer reads and publishes that chapter
- [ ] Settle the question format on 3 samples before any mass rewrite
- [ ] Correct → update → rewrite, one chapter at a time: JavaScript, TypeScript, React, then the rest
- [ ] Mark 2–3 core cards per question; the default deck is core only
- [ ] One starter issue open for contributors; reply within 7 days

### 3 — Design
- [ ] Watch 3–5 people use today's site on a phone; write what stopped them
- [ ] Picks, one at a time: type, colour, motion, layout, voice
- [ ] One design on the thread, every screen and state, 390 and 1440 px, light and dark: signed off
- [ ] Question page prototype on a real phone: thread, long code, keyboard, screen reader

### 4 — Build and release
- [ ] Spec, then question page, practice, home, the rest
- [ ] VoiceOver, NVDA, Windows forced colours, real Safari and a real phone, consent banner included (maintainer)
- [ ] Old URLs work, saved progress and the backup format survive, Lighthouse not lower than today

## Rename to Whyfloor (shipped with stage 4)

### 1. Name: Whyfloor (picked 2026-12-26)
Checked that day: `.com`, `.dev`, npm and GitHub looked free; no matching mark on TMview (IN, US, EU, GB, WIPO); no Apple app with the name (IN, US). Sound-alikes, Google Play and social handles not checked.
- [ ] Say it to 3 people and ask them to type it; if they struggle, reopen the choice (runner-up: Whydepth)
- [ ] Optional, maintainer only: register `whyfloor.com` (costs money; the site address does not change)

### 2. Identity
- [ ] Wordmark, mark, favicon, tagline and social card, signed off with the stage 3 design (originals only)

### 3. Change in the code and docs
- [ ] `SITE_NAME` (`app/src/lib/site.ts`), page titles and descriptions, `app/index.html`, roadmap description (`app/scripts/prerender.ts`)
- [ ] `Wordmark.tsx`, `geometry/ring.ts`, `StrataFigure.tsx` seed, topic covers, favicon and social cards
- [ ] Anki tag prefix (`scripts/lib/anki.ts`; check what re-import does to existing tags; card ids must not contain the name), Shiki theme name, backup download filename
- [ ] `REPO_URL` and its tests (`lib/repo.ts`), README, `CLAUDE.md`, `.claude/agents`, this file
- [ ] Finish with `git grep -i isobath`: every hit left is in the keep list

### Keep the old name in (changing these loses reader data)
- Storage key `isobath:analytics` (analytics opt-out) and backup format `isobath-progress` v1 (old backup files must still import)

### 4. Outside the code (maintainer OK for each)
- [ ] Rename the GitHub repo (old links redirect); then check the Vercel connection, comments (giscus) and issue links
- [ ] Rename the PostHog dashboard; update the portfolio link, dev.to post and LinkedIn
- [ ] Check after release: titles and social card on the live site, old URLs, saved progress, Search Console
- The web address stays `learn.sachinmaurya.com`, so no redirects or new domain are needed

## Later: progress sync (needs a spec and the maintainer's OK to start)
- Start only after stage 1 is done, 3 chapters are published and people return to practise.
- Scope: optional GitHub sign-in, used only to sync progress. Site stays static and works signed out; save on the device first. Needs account deletion, data export and a new privacy page.
- Leaning: Cloudflare Workers + D1 (check limits and pricing again when starting).
- Comments and reactions stay on giscus; don't build our own.

## Later, only if the numbers ask for it
Each gets a short spec and an OK before code; model in brackets:
- Cross-topic search with Pagefind, may replace minisearch [Sonnet]
- Mock interview: timed random questions from a path, reveal `tldr`, self-grade into FSRS [Sonnet]
- Offline reading and flashcards, `vite-plugin-pwa` [Opus spec, Sonnet build: cache bugs ship easily]
- "Run" for JS examples in a sandboxed Web Worker [Opus: runs code in the browser]
- Build-time SVG diagrams (Mermaid) for event loop, rendering pipeline, Fiber [Sonnet]
- DSA problems with tests on that runner [Sonnet]
- `.apkg` export with our own note type and CSS, if `anki_download` shows real use
- Skip: AI features, company tags, i18n (until traffic).

## Parked (don't start without maintainer)
- New topics. Order when they resume: state-and-data-fetching (scaffolded, spec `docs/superpowers/specs/2026-11-12-state-and-data-fetching-topic-design.md`) → accessibility → react-native → web-performance → web-security → testing → tooling → nodejs → http-and-apis → authentication → databases → caching → backend-patterns → messaging-and-jobs → git → ci-cd → networking → containers-and-kubernetes → cloud-and-iac → observability → data-structures-and-algorithms (after the runner) → system-design.
  - Main session on Sonnet coordinates; topic spec and questions go to the Opus `question-writer` (R21), flashcards to the Sonnet `flashcards` agent.
  - Browser-run examples run in the installed Chrome and Firefox via puppeteer-core in the scratchpad, never in the repo; browser-specific behaviour names the browser and version.
- In-browser AI (WebLLM + retrieval; no paid APIs, no fine-tuning).
