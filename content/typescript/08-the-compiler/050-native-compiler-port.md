---
title: "What is the native (Go) port of the TypeScript compiler?"
status: published
difficulty: medium
frequency: 3
core: false
tags: [typescript-7, native-port, go, tsgo, performance, language-server, compiler-api]
related:
  - typescript/the-compiler/compiler-pipeline
  - typescript/the-compiler/checking-vs-emitting
  - typescript/tsconfig-and-strictness/strict-mode-flags
  - typescript/tsconfig-and-strictness/target-lib-module
verified: 2026-12
perishable:
  - "Announced speedups 7.7x-11.9x at --checkers 4 (July 2026)"
  - "No stable API in 7.0; new API since 7.1 (December 2026)"
  - "typescript-eslint 8.77.0 still needs TypeScript 6 installed"
sources:
  - https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
  - https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/
  - https://typescript-eslint.io/packages/parser/
  - https://devblogs.microsoft.com/typescript/typescript-native-port/
  - https://devblogs.microsoft.com/typescript/announcing-typescript-native-previews/
  - https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html
  - https://github.com/microsoft/typescript-go/discussions/411
  - https://github.com/microsoft/typescript-go
  - https://github.com/microsoft/TypeScript/blob/main/tsc/CHANGES.md
tldr: >
  TypeScript 7.0 (July 2026) is the compiler and language server ported to Go
  and shipped as the normal `typescript` package with a native `tsc`. It is a port, not a
  redesign: same checking as 6.0, with parallel parse, check and emit, about 8-12x faster on
  large builds. 7.0 has no stable JavaScript API; 7.1 adds a new one.
---

## Answer

TypeScript 7 is a **native port**: the compiler and language service written in TypeScript (internal codename *Strada*, versions up to 6.x) were ported to Go (*Corsa*). The team's stated aim was to keep it faithful: same logic and structure, so results stay consistent between the two. Go was chosen because idiomatic Go resembles the existing code, giving a structurally similar codebase that makes porting changes feasible, with memory-layout control and a garbage collector that costs little for a batch compiler (from the team's "Why Go?" discussion).

Gains come from native code plus **parallelism**: 7.0 parses, type-checks and emits in parallel. The announcement reports 8x to 12x faster full builds on large open-source projects (vscode 125.7s to 10.6s) and an editor that loads far faster.

What it means in practice:

- **Install and CLI.** `npm i -D typescript` now gives a native `tsc` (my 7.0.2 install used a per-platform binary package). The previews used `@typescript/native-preview` and `tsgo`; nightlies move to `typescript@next`. New flags: `--checkers`, `--builders`, `--singleThreaded`.
- **Same language, 6.0 defaults.** 7.0 adopts 6.0's defaults (`strict: true`, `types: []`, …) and turns 6.0's deprecations into hard errors, such as `target: es5` and `moduleResolution: node10`.
- **Editor.** The language server speaks the Language Server Protocol instead of the old `tsserver` protocol.
- **A new JavaScript API.** 7.0 had only experimental `typescript/unstable/*` entry points; 7.1 (December 2026) ships `typescript/sync` and `typescript/async`. Tools that import the old `typescript` API still need 6.0, side by side via `@typescript/typescript6` (which provides `tsc6`). See the API-migration question.

For migration I would first move to 6.0, fix its deprecations (`--stableTypeOrdering` helps compare outputs), then switch the CLI to 7.

## Example

```text
# full builds, TypeScript 6 vs 7 (7.0 announcement, July 2026, default --checkers 4)
vscode   125.7s -> 10.6s   11.9x
sentry   139.8s -> 15.7s    8.9x
tldraw    11.2s -> 1.46s    7.7x

# deprecations: tsc --noEmit --target es5 --moduleResolution node a.ts
6.0.3  error TS5107: Option 'moduleResolution=node10' is deprecated and will stop functioning in TypeScript 7.0. …
       error TS5107: Option 'target=ES5' is deprecated …
7.0.2  error TS5108: Option 'moduleResolution=node10' has been removed. Please remove it from your configuration.
       error TS5108: Option 'target=ES5' has been removed. …
# 6.0.3 with --ignoreDeprecations 6.0 → exit 0; 7.0.2 with it still → TS5108

# package.json: "@typescript/native": "npm:typescript@7.0.2", "typescript": "npm:@typescript/typescript6@6.0.2"
tsc -v → 7.0.2     tsc6 -v → 6.0.3     require("typescript").createProgram → function (6.0.3)
```

## Pitfalls

- Expecting identical speedups. The announcement's own table runs from 7.7x (tldraw) to 11.9x (vscode) with the default 4 checkers, and up to 16.7x with `--checkers 8`; it says results differ across projects and machines.
- Importing the old compiler API from 7.x. `require("typescript")` on 7.0.2 and 7.1.2 returned only `{ version, versionMajorMinor }`. Pin `typescript` to the 6.0 compat package for tools that need it.
- Assuming 7.x reads old configs. `target: es5`, `moduleResolution: node10` and similar now fail with `TS5108` and `--ignoreDeprecations 6.0` no longer helps. Also `tsc a.ts` with a `tsconfig.json` present errors with `TS5112` on 6.0.3 and 7.1.2 unless you pass `--ignoreConfig`.
- Treating `--checkers`/`--singleThreaded` as correctness knobs. The announcement says the number of checkers can, in rare cases, surface order-dependent results, so pin one number in CI. (Not reproduced here.)

## Follow-ups

**Q:** Why not rewrite it from scratch or use Rust?
**A:** The team says many languages would suit a ground-up rewrite, but they wanted a port that preserves behavior and code structure so changes can move between the two codebases. Go fit that best. I only read their stated reasons, not the prototypes.

**Q:** Where does the Go code live?
**A:** The `typescript-go` repo was archived in September 2026 and says development continues in `microsoft/TypeScript`; on `main` there I listed `tsc/internal/` containing `scanner`, `parser`, `binder`, `checker`, `printer`, `transformers`, `ls` and `lsp`. How each is implemented I did not read: ❓.

**Q:** What is still different from 6.0?
**A:** `tsc/CHANGES.md` lists intentional changes; JavaScript/JSDoc support was rewritten rather than ported, and declaration emit from `.js` files differs. The 7.0 post lists the removed JSDoc forms.
