# Whyfloor design

Signed off 2026-12-26. Ships with the rename (PLAN stage 4). No app code follows from anything outside this file
and the signed-off mockup: <https://claude.ai/artifact/6kdxQzsWfedxTusUrBEbHc> (every screen and state, phone and
computer, light and dark).

The aim: help a reader say a good answer aloud, survive the follow-ups, and come back. No streaks, badges or
guilt wording.

## Brand
- Name **Whyfloor**. Tagline: "Keep asking why until you hit the floor."
- Wordmark (`2026-12-26-whyfloor/wordmark.svg`): Bricolage Grotesque 750; the `y` of "why" stands on the floor that runs under "floor".
- Mark and favicon (`2026-12-26-whyfloor/favicon.svg`): a question mark whose dot is the floor.
- Social card: wordmark, tagline, site line and three depth bars.

## Picks
- **Type:** Bricolage Grotesque headings, Source Sans 3 text, Iosevka code. Self-hosted subsets, all OFL.
- **Colour, "Bedrock":** warm stone and rust.

| Role | Light | Dark |
|---|---|---|
| page | `#faf7f2` | `#17120f` |
| answer block | `#f1e9de` | `#241c16` |
| text | `#2a2320` | `#f0e8df` |
| quiet text | `#655a52` | `#b3a497` |
| borders | `#e0d5c6` | `#3a2f27` |
| actions, links, the floor mark | `#9a3f17` | `#f0986a` |
| text on accent | `#fffaf5` | `#221008` |
| code background | `#f3ede4` | `#1f1814` |
| code keyword | `#8c2f5a` | `#e79ac0` |
| code string | `#3f6212` | `#b7cf7a` |
| code function | `#9a3f17` | `#f0986a` |
| code number | `#0f5e7a` | `#8ccbe0` |
| depth 1 | `#d9a066` | `#f2c791` |
| depth 2 | `#b4632c` | `#e08a52` |
| depth 3 | `#6e2f14` | `#b35a2c` |

- **Motion, "Landing":** a level slides open, its side line draws down, the text settles, and a floor lands under the last level. All off under reduced motion.
- **Layout, "Shaft":** one page that only grows downwards. The question comes first with the answer covered; one main button sits at the bottom. A depth list sits on the left on wide screens.
- **Voice, "Coach":** talks to the reader like a friend rehearsing with them. "Say it out loud first", "Check my answer", "Now ask why", "Try the follow-up", "That's the floor.", "I had it" / "Still shaky".

## Behaviour
- Answers are covered until asked for. A remembered "Show answers at once" setting serves readers looking something up.
- Covered answers stay in the prerendered HTML (search engines, no JavaScript).
- After each reveal, focus moves to the new heading. Code blocks take focus and scroll sideways.
- Icons and drawings are our own SVG with CSS animation: no Lottie, no animation library. Nothing moves beside reading text; only loading repeats.
- Difficulty is the word plus one to three bars in text colour, never a colour of its own.
- Paths and Roadmap are one screen, "Roadmap", with a role filter and "You are here". `/paths`, `/paths/<role>` and `/roadmap` keep working.
- Phones get a bottom menu (Topics, Roadmap, Practice, Search), hidden on question and practice screens.

## Changes from today's site
- The serif reading-font setting goes.
- Accent presets become Rust (default), Teal, Green, Violet, Rose.
- R23 still holds (colour only from `palette.ts`), but the neutrals and depth colours keep fixed warm hues: the reader's hue changes only the accent.

## Asked for after sign-off, to confirm after trying the phone prototype
<https://claude.ai/artifact/AYhEEq5XerxVaBNS7TFjcT>
- Soft sounds on reveal, floor and rating: made in the browser, **off** until the reader turns them on.
- Focus mode: only the question and answers.
- "Guess the output, then run it" on JavaScript examples. The build needs its own short spec: run in a worker inside a sandboxed iframe (no same-origin, no network), stopped after a time limit. No blank playground page.

## Choices made while building
The mockup did not show these; change any of them.
- The pitfalls sit under "Now, why?"; the deep dive and exercises sit below the floor, folded.
- Sources, "Suggest a fix" and previous/next show from the start.
- The theme choice is in the "Aa" settings; the header's topic switcher is gone (the Topics tab does that job).
- A topic page shows a chapter's questions only while filtering; each chapter opens its own page.
- Depth colours are decoration, so the 3:1 contrast test no longer covers them.

