# T-020b - the mutation recipe names the failure it actually produces: plan

Written before any change, from the code and the runs in this worktree. Every line reference was read, not recalled.

## 1. What the task says, and what the docstring says today

T-016's objection O-4 is a record defect: `tests/unit/screen-arrangement.test.mjs` lists the mutations that must fail it, and
one of them does not produce the failure it names. The line, at `tests/unit/screen-arrangement.test.mjs:33`:

> `  - drop one `</g>` from the drawing: the walk reports the panel unclosed instead of reading an empty body;`

Two things are wrong with it, and the second is worse than the one the task text names:

1. It does not say which `</g>`. `src/ui/draw.mjs` closes seven groups: the leaderboard's per-row group (`:235`), the
   minimap scene group (`:357`), the result group (`:402`), the `group()` helper that wraps every panel (`:412`), the
   `mapArea` panel group (`:454`), the map-offset group (`:467`) and the `<g data-hud="1">` group (`:471`).
2. The failure it names is not the one a single drop produces. Dropping the minimap scene group's close absorbs what
   follows it and the exact-count assertion is what fails. Three of the seven closes can be dropped on their own and this
   file stays green.

The sweep that establishes both is in `evidence/t020b-runs.out.txt`, run at `a68b93beeb` in this worktree, and it is the
whole of section 2.

## 2. The measured sweep

Each row is one close removed from an otherwise untouched tree, `node --test tests/unit/screen-arrangement.test.mjs`,
6 pass 0 fail before and after:

| close dropped | result | failure text |
| --- | --- | --- |
| `:235` the leaderboard's per-row group | 0 pass, 6 fail | "the leaderboard panel's group never closes" |
| `:357` the minimap scene group `<g data-minimap="1">` | 2 pass, 4 fail | "the minimap panel's body holds 456 rects where the whole body has 434" |
| `:402` the result group `<g data-result="1">` | 6 pass, 0 fail | none - the file stays green |
| `:412` the `group()` helper, every panel's own group | 0 pass, 6 fail | "the strip panel's group never closes" |
| `:454` the `mapArea` panel group | 4 pass, 2 fail | "the mapArea panel's group never closes" |
| `:467` the map-offset group | 6 pass, 0 fail | none - the file stays green |
| `:471` the `<g data-hud="1">` group | 6 pass, 0 fail | none - the file stays green |

Two more runs, the recipes the docstring will name:

- `:357` alone: 2 pass, 4 fail, and the count failure reads "the minimap panel's body holds 456 rects where the whole body
  has 434".
- the minimap panel's own close (the `group('minimap', ...)` call at `:419`) and `:471` together: 0 pass, 6 fail, every
  failure reading "the minimap panel's group never closes".

Why `:471` alone stays green is worth recording because it is the trap: the `<g data-hud="1">` group holds the panels, so
dropping its close leaves the last panel's own close to terminate the hud group and the walk reads a well-formed tree. It
only shows as an unclosed panel when the minimap's own close is gone too, and then the panel that reads unclosed is the
minimap, not the hud.

## 3. The change

One docstring bullet in `tests/unit/screen-arrangement.test.mjs`, replaced by three. No assertion, no threshold, no test
body, no other file:

```
 *  - drop the `</g>` that closes the minimap's own `<g data-minimap="1">` (draw.mjs:357): the body absorbs everything
 *    drawn after it and the failure is the exact count - "the minimap panel's body holds 456 rects where the whole body
 *    has 434". "Drop one `</g>`" is not the recipe and this line used to say it was: the result group's close, the
 *    map-offset group's and the `<g data-hud="1">` group's can each be dropped on their own and this file stays green;
 *  - drop the minimap panel's own close and the `<g data-hud="1">` group's close together (draw.mjs:419 and :471): every
 *    failure reads "the minimap panel's group never closes";
```

Both recipes are run at the implementation round's tree and quoted there, as `acceptance.md` A1 requires, and the sweep
above stays in the evidence file beside them.

## 4. Acceptance mapping

**A1** asks for the docstring to state, for each of the two mutations, the failure it actually produces, verified by running
them at the round's tree with the failure text quoted in the record, no assertion or threshold or test body changed, and the
gate green with the same count. Section 3 is that wording, section 2 is the run, and the only file this task changes is the
docstring: the gate's test count stays at 366, which is the count the integration branch carries at `a68b93b`.

**The number in the acceptance text is one off, and it is not mine to change.** A1 says the count failure reads "455 rects
against 434". At this tree the run says **456** against 434. The total is 434 in both, so a rect moved across the minimap's
boundary after T-016 closed; T-025's resource bar is the last change to `src/ui/draw.mjs` and is the obvious candidate, but I
have not proved which commit moved it and I am not asserting one. I have written the docstring with the number the run
produces, 456, because a docstring that quotes a number the tree does not produce is the same defect this task exists to fix.
If the operator wants A1's 455 to stand, the acceptance text needs the tree it was measured on, or the number, corrected - the
Architect may not edit `acceptance.md`. This is the one open question in this plan.

## 5. Risks

- **A docstring cannot be tested.** Nothing in the gate reads the prose, so the recipes are kept honest by the record, not by
  an assertion. The mitigation is that both are run and quoted in the round that changes them, and the sweep is in the same
  evidence file, so the next reader can see that `:402`, `:467` and `:471` stay green rather than take it on trust.
- **The line numbers will rot.** `draw.mjs:357` is right for this tree and will move. The recipe names the group it closes as
  well as the line, so a reader can find it after the number has drifted.
- **The other files that copy this pattern** are out of scope by the task text; they are corrected when they are next touched.
