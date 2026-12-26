# Guess the output, then run it

Asked for on 2026-12-26, after the Whyfloor sign-off. **Optional:** it is built as its own commit, so it can be left out.

## What the reader gets
Under a JavaScript example on the question page: "Guess the output, then run it". It opens the code in a text box they can
change, with Run and Reset. There is no blank playground page.

## Which examples
On a JavaScript topic question, a ```js block in **Example** with no fence options other than `script`, that prints with `console`, and uses nothing a
sandboxed worker lacks (`import`, `export`, `require`, `process`, `document`, `window`, `fetch`, `gc`) or the policy blocks (`eval`, `Function`, `import()`). `content:build`
picks them; questions are not edited. Code with no options runs in strict mode, as `examples:check` runs it.

## Safety
The code is the reader's own to change, so it is treated as untrusted.
- It runs in a web worker inside an `<iframe sandbox="allow-scripts">`: no same origin, so no cookies, storage or page.
- The frame carries its own policy, `default-src 'none'` with workers from `blob:` only, on top of the page's policy,
  which allows the frame's one script by hash. So the code has **no network**.
- The worker is stopped after 2 seconds or 200 lines. The page drops the frame if nothing comes back.
- The page only reads messages from that frame, and shows them as text.

## What changes in the site's policy
The frame inherits the page's policy, so the page's must also allow the frame's one script (by hash) and
`worker-src 'self' blob:`. `script-src` still has no `unsafe-inline` or `unsafe-eval`.

## Not checked yet
Safari and real phones. Run in Chrome and Firefox on 2026-12-26: every offered example, an endless loop, the line cap, a thrown error, and blocked network and page access.
