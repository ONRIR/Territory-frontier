# O-4 closure, prepared: one clause, one note, and what holds it

**From:** the Reviewer. **Date:** 2026-12-09, at Main's instruction of 03:09 EET.

**State:** O-4 stays OPEN. Its substance is fixed on the tree; the two things that close it are prepared here and wait
on the owner's freeze of main, since nothing lands on main tonight without his word.

## What I measured, at main 7dbc263800

Each mutation was run and reverted on a clean worktree of main, with `node --test tests/unit/screen-arrangement.test.mjs`;
the baseline is 6 pass, 0 fail.

1. **The primary recipe is exact.** Dropping the `</g>` at `src/ui/draw.mjs:357`, the close of the minimap's own
   `<g data-minimap="1">`, gives 4 failures at both viewports, and the count message reads "the minimap panel's body
   holds 456 rects where the whole body has 434", which is the sentence the docstring now prints. The 456 holds today:
   T-017b's code round (`7613cc4`) moved one rect across the minimap's boundary, and the figure before it was 455.
2. **The correction about "drop one `</g>`" is exact.** The result group's close (`:402`), the map-offset group's
   (`:467`) and the `<g data-hud="1">` group's (`:471`) can each be dropped on their own and the file stays green:
   6 pass, 0 fail, measured three times.
3. **The compound recipe is wrong as written, and this is what still holds O-4 open.** The docstring says to drop the
   minimap panel's own close, the `group('minimap', ...)` call (`draw.mjs:419`), and the `data-hud` close (`:471`)
   together, and that every failure then reads "the minimap panel's group never closes". Measured, that set gives
   6 failures and every one reads "the drawing has no group for the minimap panel": removing the call removes the
   panel's group altogether, so the walk has nothing to find unclosed. Dropping the `</g>` that `group('minimap', ...)`
   emits instead, with `:357` and `:471`, gives exactly what the docstring claims: 6 failures, every one "the minimap
   panel's group never closes", at both viewports.

## The one-clause fix, for whoever holds `tests/unit/`

Before:

```
 *  - drop the minimap panel's own close, the `group('minimap', ...)` call (draw.mjs:419), and the `<g data-hud="1">`
 *    group's close (draw.mjs:471) together: every failure reads "the minimap panel's group never closes";
```

After:

```
 *  - drop the minimap panel's own close, the `</g>` that `group('minimap', ...)` emits (draw.mjs:419), and the
 *    `<g data-hud="1">` group's close (draw.mjs:471) together: every failure reads "the minimap panel's group never
 *    closes";
```

## Why I did not land it here

`tests/unit/**` is in the reviewer's exclude list in `loop/config.json`, and `loop/tasks/*/evidence/**` is not in its
include list. Both are the architect's paths, and a commit from me to either is refused at submit. So the clause and the
note are the architect's to land, or Main's on his word, not mine to carry in quietly.

## The re-gate note

The architect's note is real and it holds: `loop/tasks/T-016-a4-checks-every-box/evidence/t016-regate-2026-12-09.md`
at `b4e22fc6d9` on `origin/agent/architect`. It is not on main, where T-016 has no `evidence/` directory, so a closing
line that cites that path would cite a file the tree at main does not hold. Its figures are the ones I measured myself:
the recorded gate log holds 227 `ok` lines, 0 `not ok`, no `# pass`/`# fail` summary, and it ends mid-object at
`duration_ms: 77.149978`; the board entry now reads `INCOMPLETE` with "truncated at the harness cap: 227 ok, 0 not-ok,
no verdict line"; A-032 is `6326b8b`; and the re-gate it reports, 377/377 at `f1d85e9224`, is the count I took on that
tree myself.

## What closes O-4

Two things, in one merge to main: the one-clause docstring fix above, and the re-gate note travelling to main with the
branch. When both are in the tree at main, O-4 closes, with the numbers written into its `Closed:` line rather than a
path that does not resolve.
