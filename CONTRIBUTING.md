# Contributing to Whyfloor

Whyfloor is interview questions answered in depth, and there is a lot left to check and write. Anyone can help.

## What you can do

| Job | Issue label | Needs |
|---|---|---|
| Check a chapter of drafted answers | `content: check` | Reading primary sources and running code |
| Write the planned questions of a chapter | `content: write` | Knowing the topic well |
| Plan and write a new topic | `content: new topic` | Knowing the topic well; an outline comes first |
| Report or fix a mistake | **Correction** or **Outdated** form, or "Suggest a fix" on the site | A source |
| Report or fix a site bug | **Site bug** form | |

The [project board](https://github.com/users/maurya-sachin/projects/4) shows what is free, claimed and in review. Browse the [open issues](https://github.com/maurya-sachin/whyfloor/issues). Questions and ideas go to [Discussions](https://github.com/maurya-sachin/whyfloor/discussions).

## Before you start

- Comment on the issue to say you are taking it, so two people don't do the same work. Take one at a time.
- If there is no pull request after two weeks, someone else may take it. Part of a chapter is welcome: say which questions.
- For a new feature, open an issue before writing code. [`PLAN.md`](PLAN.md) lists the settled decisions.

## Set up

You need Node 24 (the content scripts run TypeScript natively). Fork the repository, then:

```sh
git clone https://github.com/<you>/whyfloor.git
cd whyfloor
git switch dev
git switch -c my-change
cd app
npm ci
npm run dev
```

**Open your pull request against `dev`, not `main`.** `main` is the live site.

## Check a chapter of answers

A `draft` answer is written but nobody has confirmed it. For each question in the chapter:

1. Run the example and every exercise yourself: Node 24 for JavaScript, a real browser for HTML, CSS and Web APIs, a real project for framework behaviour. Each `// →` comment and `**Answer:**` must match what you saw.
2. Check every claim against a primary source you opened (spec, MDN, official docs; see [Research](templates/README.md#research)). Add the source to `sources` if it is missing.
3. Fix what is wrong, unsupported or out of date. Keep edits small and within the word limits. If you cannot confirm a claim, soften it or say so in the pull request.
4. Set `verified` to the current month. Leave `status: draft`: the maintainer publishes.
5. Fix any flashcard in `content/flashcards/<topic>.yaml` that the change makes wrong. Never change a card's `id`.

In the pull request, say for each question what you ran (with versions), which sources you read, what you changed, and what you could not confirm. A question with no change still gets a line.

## Write questions

Read the [writing guide](templates/README.md) first; it is the format the checks enforce.

- **Planned questions** already exist as stubs. Fill them in, set `status: draft` and `verified`.
- **New topics** start with an outline in the issue: the chapters and the questions in each. Wait for the maintainer to agree before writing. Then add the stubs (`npm run content:scaffold`, or `npm run content:new` for one question).
- Coverage gaps inside a chapter show as `→ —` in its README; `npm run content:status` lists them.

## Run the checks

In `app/`, before you open a pull request:

```sh
npm run content:sync     # updates the README tables
npm run content:check
npm run examples:check   # JavaScript and TypeScript examples only
```

For code changes also run `npm run format:check`, `npm run lint`, `npm test` and `npm run build`. Code conventions are in [`.claude/notes/style.md`](.claude/notes/style.md).

CI runs on every pull request. It checks format and code, not whether an answer is true: that is what the review is for.

## Rules

- Write in your own words. Never copy from books, courses, blogs or other question banks.
- Primary sources only. Blogs can point you to a source; they are not one.
- AI tools are fine, but you answer for the result: every claim checked against a source you opened, every example run by you.
- One question per pull request for new writing, one chapter at most for checks.

## Licence

By opening a pull request you agree that code is licensed under [MIT](LICENSE) and that questions and flashcards in `content/` are licensed under [CC BY-NC-SA 4.0](content/LICENSE).
