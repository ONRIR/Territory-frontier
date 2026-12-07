# T-016 plan - A4 checks every box, and the chip's delta follows what ran

Revision 1, 2026-12-07.

## Understanding

Two blind spots, both measured on the bytes `demoScreen({ state: demoState(), viewport })` returns today, at
390x844 and 844x390 (the two viewports the file already uses). Every number below is counted from that string, not
read off the drawing.

**O-14, the body stops at the first close.** `screen-arrangement.test.mjs` finds a panel's drawing with
`/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/`, which ends at the first `</g>` it meets. The leaderboard draws a
`<g data-leaderboard-row="N">` per row (rank, swatch, name, value), so the capture ends at the first row's close:
measured, the leaderboard's body holds **4 strings and 2 rects** by that regex and **7 strings and 3 rects** by a
walk that counts `<g>` depth. Six of the seven strings the panel draws are unchecked, and the second row's swatch
with them. The minimap's 433 dots sit inside `<g data-minimap="1">`, so the captured body is unbalanced - one
group opened, none closed - and nothing notices: the same walk that would catch it is the one that is missing.

**O-14, everything that is not a string or a hit.** The file holds **493 `<rect>`**: 467 inside the seven panel
bodies (each panel's own background is one of them), 20 hit rectangles, 2 full-screen backgrounds and 4 overlay
name plates. The test checks the 20 hits and the 7 panel backgrounds. The other 466 - the strip's chip and control
backgrounds, the card's boxes, the action bar's, the rail's, and the minimap's 434 - are checked against nothing.
That is why the reviewer's `translate(0,120)` on the minimap's scene leaves the file green: a group's transform
does not change the x/y attributes of the rects inside it, so a test that reads only those attributes cannot see
the map move out of its own panel.

**O-15, the delta decided by the number.** `src/ui/screen.mjs` sets `const movement = outcomes.length > 0 ? ... : 0`
and then `const goldDelta = movement === 0 ? null : movement`. A step that legitimately nets zero and a step that
never ran are the same value, so the chip prints the nation's forecast where the truth is `0`. On the demo state
every step moves 24, so no existing test reaches the path.

## Approach

1. **One helper that returns a panel's body by depth**, in the test file, written to be copied (task.md's rule):
   find `<g data-panel="NAME">`, walk forward counting `<g ...>` (self-closing tags excluded) and `</g>` until the
   depth returns to zero, and return the body plus the transforms of the groups it sits in. A walk that reaches
   the end of the file without closing returns `unclosed` and the test fails naming the panel - a body that never
   closes is a failure, not an empty panel.
2. **A second helper that checks a body**, transform-aware: every rect's effective box is its own `x`/`y` plus the
   `translate()` of every group enclosing it inside the body, checked against that panel's rectangle. A transform
   the helper cannot read - `scale`, `rotate`, `matrix`, or a `translate` with a unit - is a failure naming the
   panel, not a silent skip (D-001).
3. **Every rect in the file accounted for** (D-003): each rect is inside exactly one panel body and is checked
   against that panel, or it is a hit rect and is checked as today, or it is one of the two full-screen
   backgrounds or one of the four overlay plates, which the test names and counts (2 and 4, asserted). The
   identity `bodies + hits + backgrounds + plates == total` is asserted, so a rect drawn outside every panel fails
   the file instead of slipping past it.
4. **Counts asserted so a body found empty cannot pass**: the leaderboard's strings equal `1 + 3 x nations` and
   its rects equal `1 + nations` (7 and 3 on the demo's two nations); the minimap's rects equal the scene's shape
   count plus 2 (`data-shapes` 432, its own background and its frame: 434); every panel's body holds at least its
   own background and one drawn element. The strings, the hit rectangles, the panel-against-panel check and the
   viewport check stay as they are.
5. **O-15 in `src/ui/screen.mjs`**: the fallback is decided by what ran, not by the number -
   `const settled = outcomes.some((outcome) => outcome.ok && outcome.type === 'end-step')` and
   `const goldDelta = settled ? drawn.ledger.balanceOf(deltaPlayer) - goldBefore : null`. A step that nets zero
   prints `0`; a refused build prints the forecast as today, because no `end-step` was accepted, so A1 stays
   green. The case where another nation settled and the selected one did not is recorded in D-002.
6. **A test for the zero-net step**: build a state, find the army size whose settlement reports
   `income.gold === 0` by stepping candidate counts, assert that a size was found and that the settlement's own
   reported net is 0, then assert the chip's drawn delta is `0` and not the forecast. The state is built for the
   test, not waited for in the demo.

## Decisions

- **D-001** - a depth walk, and a transform the walk cannot read is a failure rather than a skip.
- **D-002** - the chip's delta follows what ran: a settlement that ran prints its movement, including zero; the
  forecast stands in only when no settlement ran at all, and the selected nation's own balance is what moves.
- **D-003** - every rect in the file is accounted for: inside a panel, a hit, or one of the named and counted
  non-panel elements.

## Test plan

| Test | What it asserts | Mutation that must fail it |
| --- | --- | --- |
| A4 arrangement (A1) | the leaderboard's body by depth holds 7 strings and 3 rects, the count derived from the snapshot's nations; a body that does not close fails naming the panel | put the first-close regex back: the leaderboard reads 4 strings and the count assertion fails; drop one `</g>` from the drawing: the walk reports the panel unclosed |
| A4 arrangement (A2) | every rect inside every body is inside its panel, with the counts asserted and the identity over all 493 rects | move the strip's first chip background 20 px up (`y - 20`): fails naming the strip. A body emptied by a truncated capture fails the count before it can pass |
| A4 arrangement (A3) | `translate(0,120)` on the minimap's scene fails at both viewports and names the minimap | the reviewer's own mutation, run in the round and reverted, with the failure text in the round's report and the file's docstring |
| A4 chip delta (A4) | a state whose settlement nets zero draws `0` as the delta, and a refused command still draws the forecast | restore `movement === 0 ? null : movement`: the zero-net step draws the forecast and the assertion fails |
| kept as they are | every string is a `<text>` with content and a position, every hit rect is inside its panel and the screen, no two panels intersect, everything is inside the viewport | the existing O-11 mutation, `layoutCard`'s contents 30 px above their panel |

Each mutation is run and reverted before the round is submitted, and `screen-arrangement.test.mjs`'s docstring
names them (task.md's rule).

## Acceptance mapping

- **A1** - the depth walk, the leaderboard's `1 + 3 x nations` strings, and the unclosed-body failure (step 1, 4).
- **A2** - every rect checked against its panel, the per-panel counts, and the identity over all 493 rects
  (steps 2, 3, 4).
- **A3** - the `translate(0,120)` mutation, both viewports, naming the minimap (step 2's transform-aware walk is
  what makes it bite; the mutation is run in the round).
- **A4** - the `settled` rule in `src/ui/screen.mjs` and the zero-net test (steps 5, 6), with the refused-command
  case still green.

## Risks

- **The identity is strict.** A future chrome rect drawn outside every panel group fails this file until someone
  names it in the allowlist and its count. That is the intended cost: the alternative is the blind spot this task
  exists to close, and the failure message says which rect and where.
- **The zero-net state is found by search.** If no army size in the searched range nets exactly zero the test
  fails loudly rather than skipping; that would mean the range or the arithmetic is wrong, and the round would
  say so instead of shipping a test that never reaches the path.
- **The minimap's `data-shapes + 2`** couples the test to the minimap drawing one dot per scene shape. If a later
  task changes that, the assertion must change deliberately, which is the point of counting it.
- **O-15's other-nation case** prints `0` rather than that nation's forecast. It is in D-002 with the reason, and
  the round will say so in the report so the reviewer can dispute it if it reads the criterion differently.
