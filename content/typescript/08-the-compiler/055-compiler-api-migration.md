---
title: "How do tools built on the TypeScript compiler API move to the native compiler?"
status: published
difficulty: hard
frequency: 2
core: false
tags: [typescript-7, compiler-api, ipc, typescript-eslint, volar, content-mappers, language-service-plugins]
related:
  - typescript/the-compiler/native-compiler-port
  - typescript/the-compiler/compiler-pipeline
  - typescript/the-compiler/checker-and-tsserver
  - typescript/tsconfig-and-strictness/migrating-to-typescript-7
verified: 2026-12
perishable:
  - "7.1 API checked on 7.1.2; typescript/wasm is experimental"
  - "typescript-eslint 8.77.0 peer range: typescript <6.1.0"
  - "typescript-eslint native backends are experimental (EXPERIMENTAL_backend)"
  - "@vue/content-mapper is a v4 alpha (4.0.0-alpha.20)"
sources:
  - https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
  - https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/
  - https://github.com/microsoft/TypeScript/issues/63800
  - https://github.com/microsoft/typescript-go/pull/711
  - https://github.com/typescript-eslint/typescript-eslint/issues/10940
  - https://github.com/typescript-eslint/typescript-eslint/pull/12803
  - https://github.com/typescript-eslint/typescript-eslint/issues/13457
  - https://typescript-eslint.io/packages/parser/
  - https://github.com/vuejs/language-tools/issues/5381
  - https://github.com/vuejs/language-tools/pull/6170
tldr: >
  TypeScript 7.0 has no stable API: its `typescript` entry exports only the version. 7.1
  (December 2026) adds a new, different API in `typescript/sync` and `typescript/async`, a client
  making IPC calls to the native process. Tools port to it; tsserver plugins become content
  mappers or API clients. Tools not yet ported run on `@typescript/typescript6`.
---

## Answer

The 6.0 API was the compiler itself: `require("typescript")` loaded it into your process, so tools held `ts.Node` and `ts.Type` objects, patched the language service (tsserver plugins) and passed custom transformers to `emit`. The Go port cannot do that. The team's API issue (#63800) says: "we can't dynamically link third-party code into the server process."

- **7.0** ships no API. On 7.0.2 the `typescript` entry exports only `version` and `versionMajorMinor`; experiments sit under `typescript/unstable/*`. API tools keep 6.0 through an npm alias, `"typescript": "npm:@typescript/typescript6"`, with 7.0 installed under another name for the CLI.
- **7.1** (stable since 17 December 2026) ships a new, different API: `typescript/sync`, `typescript/async`, `typescript/ast`, `typescript/fs`. A JavaScript client spawns the native compiler and calls it over IPC. The API, programs and snapshots are disposable (`using`), and types and symbols are remote handles with lazy methods (`type.getSymbol()`, not `type.symbol`). Much of `Program` and `TypeChecker` is mirrored, but every call is a round trip.

Per tool:

- **typescript-eslint** (8.77.0, peer `typescript <6.1.0`) still needs 6.0 installed. An opt-in `projectService: { EXPERIMENTAL_backend: 'tsgo' }` (merged November 2026) uses 7.1, installed beside it as `@typescript/native`; its PR measured up to ~1.5x slower on many files until bulk APIs land.
- **Volar-based tooling** (Vue, Astro, Svelte, MDX) moves to **content mappers**: a package listed in tsconfig's `contentMappers` that gives TypeScript a virtual TypeScript view of, say, `.vue` files, with mappings back. Editors use it; `tsc` needs `--runExternalCode`.
- **Language-service plugins** have no in-process equivalent: rewrite one as a content mapper or as a separate server that queries TypeScript through the API.
- **Custom transformers**: 7.1.2's `emit()` takes none.

## Example

```ts no-run
// check.ts with typescript@7.1.2; node check.ts (Node 24.24 strips types)
import { API } from "typescript/sync";

using api = new API(); // spawns the native compiler, closed at scope end
const program = api.createProgram(["sample.ts"], { strict: true, noEmit: true });
const checker = program.getProject().checker;

for (const d of program.getSemanticDiagnostics("sample.ts")) {
  console.log(`TS${d.code} ${d.text}`);
}
const point = checker.getTypeAtPosition("sample.ts", 6)!; // `point`
console.log(checker.typeToString(point));
console.log(checker.isTypeAssignableTo(point, checker.getNumberType()));
// sample.ts: const point = { x: 1, y: 2 }; const label: string = 42;
// → TS2322 Type 'number' is not assignable to type 'string'.
// → { x: number; y: number; }
// → false

// The 6.0 shape it replaces (in-process objects, nothing to dispose):
//   import ts from "typescript";
//   const program = ts.createProgram(["sample.ts"], { strict: true, noEmit: true });
//   const checker = program.getTypeChecker();
// On 7.0.2 and 7.1.2, `import ts from "typescript"` has only version fields.
```

## Pitfalls

- Bumping `typescript` to 7.x in a repo with typed linting. npm fails with `ERESOLVE` on typescript-eslint 8.77.0's peer range; with `--force`, requiring `@typescript-eslint/typescript-estree` throws `TypeError: Cannot read properties of undefined (reading 'Cjs')` (it reads `ts.Extension.Cjs`).
- Porting call for call. Each checker call is an IPC round trip; 7.1.2 offers `api.batch(...)` with `.gen` request generators, so fetch in bulk where you can.
- Building on 7.0's `typescript/unstable/*`. 7.1 moved it (`typescript/unstable/sync` became `typescript/sync`) and changed shapes: 7.0.2 had `updateSnapshot`, 7.1.2 has `createProgram` and `createSnapshot`.
- Leaking remote state. Objects live in the native process until disposed: use `using` or call `dispose()`/`close()`.

## Follow-ups

**Q:** Is the 7.1 API final?
**A:** It shipped with stable 7.1, outside `unstable/`; the announcement marks only `typescript/wasm` as experimental. Tool support is younger: typescript-eslint still calls its native backends experimental and tracks formal 7.1 support in issue #13457.

**Q:** How do you run 6.0 and 7.0 in one repo?
**A:** The 7.0 announcement's recipe: `"typescript": "npm:@typescript/typescript6@^6.0.2"` for anything that resolves `typescript`, plus `"@typescript/native": "npm:typescript@^7.0.2"` for the fast CLI. The compat package also provides a `tsc6` binary; its latest version is 6.0.2.

**Q:** What happens to `vue-tsc`?
**A:** Vue Language Tools v4, in alpha in December 2026, removes it: `tsc --runExternalCode` with `@vue/content-mapper` replaces `vue-tsc --noEmit`. For v3, `typescript-native-bridge` runs vue-tsc's checking on the native compiler, about 2.7x faster on their repo.
