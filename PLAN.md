# PLAN

Open work and settled rules only. Keep it lean: see `CLAUDE.md` → Plan hygiene.

## Now
- Branch `dev`; `main` is production. Whyfloor was released on 2026-12-27; repo `maurya-sachin/whyfloor`.
- Doing: nothing in stage 2; the maintainer stopped the answer checks on 2026-12-29. Published: all of JavaScript (183), TypeScript (63) and React (54), browser 01–09 (46), Next.js 01–02 (12). 104 drafts left: browser 10, HTML and CSS, Next.js 03–10.
- Next: a GitHub issue per chapter left, so contributors can check them (the maintainer approves the text first), and make the repo open-source ready. Browser 10, HTML and CSS 01 and Next.js 03 are checked but not published: ask before opening issues for them.
- Open for the maintainer: **Waiting on the maintainer**.

## Resume (stage 2)
1. In `app/`, `npm run content:status` shows published questions per chapter. Take the first chapter not fully published, in the order above.
2. Check every answer in that one chapter against primary sources (Opus, R21); fix; publish when it passes (R24).
3. Keep finished chapters uncommitted or as patches in the shared files until the work session ends or pauses. Claude project sessions keep the checking brief, chapter notes, unpushed patches and progress table under `content-checks/`.
4. At the end of the session (R25): `content:sync`, `content:check`, `examples:check`, `test`, `build`, then one commit for the batch and one push: `dev`, wait for CI, then `main`. Update **Now** in the same commit.

## Waiting on the maintainer
- [ ] Portfolio still says isobath: passed to the portfolio project, not confirmed done
- [ ] Check in Search Console that the new name and pages are picked up (sitemap submitted 2026-12-27)
- [ ] Rich Results test, social card validator, PostHog email and annotations
- [ ] Protect `main` (CI must pass) and turn on Dependabot alerts
- [ ] Optional: register `whyfloor.com` (costs money; the site address does not change)
- [ ] Optional: watch 3–5 people use the site on a phone and write what stopped them
- [ ] Optional: depth colour 1 is 2.15:1 on the page (decorative); change only if wanted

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
| 2026-12-26 | Design signed off: Bricolage Grotesque, Source Sans 3, Iosevka; "Bedrock" colours; "Landing" motion; "Shaft" layout; "Coach" voice |
| 2026-12-26 | Paths and Roadmap become one Roadmap screen; old addresses keep working |
| 2026-12-27 | Release without the maintainer's Mac, iPhone and screen reader tests or the say-the-name test |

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
- R13 Brand: **Whyfloor, by Sachin Maurya**, "Keep asking why until you hit the floor." Wordmark, mark, type, colours, motion, layout and voice: `docs/superpowers/specs/2026-12-26-whyfloor-design.md`. Originals only.
- R14 Hosting: Vercel, host `learn.sachinmaurya.com`, production from `main`. Project root = repo root (Vercel's Root Directory can't reach `../content`); `vercel.json` builds `app/`, sets `cleanUrls`, rewrites unknown paths to `/app-shell` (with `cleanUrls`, the `.html` destination is 308-redirected and 404s) and redirects `/portfolio`. The old GitHub Pages site is retired.
- R15 Data: `manifest.json` + `topics/<slug>/{index,search,flashcards}.json`; a topic's shard loads on demand, never one big file.
- R16 Licence: code MIT (`LICENSE`); questions and flashcards in `content/` CC BY-NC-SA 4.0 (`content/LICENSE`).
- R17 Paths: `content/paths/<role>.yaml` (ordered `<topic>` or `<topic>/<chapter>` entries with a one-line `why`, unique `order`, optional `start` question), validated by `content:check`; format in `templates/README.md` → Paths.
- R18 Progress backup: JSON `whyfloor-progress` v1 (files saved as `isobath-progress` still import); import merges and never carries HTML; max 20 new flashcards per session.
- R19 Prerender: every content page ships as `dist/<path>.html` and hydrates; no module touches `window`/`document`/`localStorage` at import time; browser-only state renders neutral on the server; unknown paths fall back to `app-shell.html`.
- R20 Freshness: stale = verified 12+ months before the build month; labels Draft/Reviewed/Legacy come from `status` and `legacy`; `Covers` is authored in topic READMEs directly above Track; the changelog lists published questions only.
- R21 Content accuracy work (writing questions, audits) runs on Opus; Sonnet only for mechanical work such as flashcards from finished text.
- R22 JS examples with `// →` run in CI (`examples:check`, spec `docs/superpowers/specs/2026-11-05-example-runner-design.md`); fence meta `script`/`no-run`; a new example must pass or say why it can't.
- R23 Colour has one source: `src/theme/palette.ts`; never hard-code a colour elsewhere. Users pick a hue only, and it changes only the accent; neutrals, syntax and depth colours are fixed; lightness is fixed so contrast holds.
- R24 Publish chapter by chapter: a chapter goes `published` once its answers pass the check against primary sources. On 2026-12-27 the maintainer gave that OK for every chapter in this pass ("publish after checking"). Unchecked questions stay `draft`.
- R25 Few commits (maintainer, 2026-12-27): one meaningful commit per batch of work and one push per work session. No separate commits for each chapter or for minor changes.

## Stages

### 2 — Content correction and update
- [ ] Check and publish every draft chapter (**Resume**)
- [ ] Settle the question format on 3 samples before any mass rewrite
- [ ] Update and rewrite where needed, one chapter at a time
- [ ] Mark 2–3 core cards per question; the default deck is core only
- [ ] Reply to contributors within 7 days (starter issues 3–6 are open)

### 4 — After release
- [ ] On the live site: saved progress from the old site still shows; Lighthouse not lower than before
- [ ] PostHog (checked 2026-12-26): `practice_session_finish` and `flashcard_session_finish` never fired in 60 days; `dead-clicks-autocapture.js` is blocked by filename

## Old names still read (keep)
- Reader data `isobath:analytics` and `isobath-progress` were renamed to `whyfloor:analytics` and `whyfloor-progress`; the old names are still read.
- Anki decks imported before card ids are named `isobath::…` and update from `anki-update.txt` (matched on the front).
- Tags `v1-archive`, `v1-site-archive`, `archive/improvements` stay.

## Later: progress sync (needs a spec and the maintainer's OK to start)
- Start only after the content pass (stage 2), once people return to practise.
- Scope: optional GitHub sign-in, used only to sync progress. Site stays static and works signed out; save on the device first. Needs account deletion, data export and a new privacy page.
- Leaning: Cloudflare Workers + D1 (check limits and pricing again when starting).
- Comments and reactions stay on giscus; don't build our own.

## Later, only if the numbers ask for it
Each gets a short spec and an OK before code; model in brackets:
- Cross-topic search with Pagefind, may replace minisearch [Sonnet]
- Mock interview: timed random questions from a path, reveal `tldr`, self-grade into FSRS [Sonnet]
- Offline reading and flashcards, `vite-plugin-pwa` [Opus spec, Sonnet build: cache bugs ship easily]
- Build-time SVG diagrams (Mermaid) for event loop, rendering pipeline, Fiber [Sonnet]
- DSA problems with tests on the run-the-example sandbox [Sonnet]
- `.apkg` export with our own note type and CSS, if `anki_download` shows real use
- Skip: AI features, company tags, i18n (until traffic).

## Parked (don't start without maintainer)
- New topics. Order when they resume: state-and-data-fetching (its planned questions are not written yet; spec `docs/superpowers/specs/2026-11-12-state-and-data-fetching-topic-design.md`) → accessibility → react-native → web-performance → web-security → testing → tooling → nodejs → http-and-apis → authentication → databases → caching → backend-patterns → messaging-and-jobs → git → ci-cd → networking → containers-and-kubernetes → cloud-and-iac → observability → data-structures-and-algorithms (after the runner) → system-design.
  - Main session on Sonnet coordinates; topic spec and questions go to the Opus `question-writer` (R21), flashcards to the Sonnet `flashcards` agent.
  - Browser-run examples run in the installed Chrome and Firefox via puppeteer-core in the scratchpad, never in the repo; browser-specific behaviour names the browser and version.
- In-browser AI (WebLLM + retrieval; no paid APIs, no fine-tuning).
