# T-016 plan - A4 checks every box, and the chip's delta follows what ran

Revision 2, 2026-12-07. Revision 1 was rejected on one major (O-1: A4's test cannot tell the two readings apart,
and its named mutation stays green) and two minors (O-2: three counts in the Understanding were wrong; O-3: the
per-panel count as worded cannot be met by the toast). All three are answered here; the approach is unchanged.

## Understanding

Two blind spots, both measured on the bytes `demoScreen({ state: demoState(), viewport })` returns today, at
390x844 and 844x390 (the two viewports the file already uses). Every number below is counted from that string, not
read off the drawing.

**O-14, the body stops at the first close.** `screen-arrangement.test.mjs` finds a panel's drawing with
`/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/`, which ends at the first `</g>` it meets. The leaderboard draws a
`<g data-leaderboard-row="N">` per row (rank, swatch, name, value), so the capture ends at the first row's close:
measured, the leaderboard's body holds **4 strings and 2 rects** by that regex and **7 strings and 3 rects** by a
walk that counts `<g>` depth. Three of the seven strings the panel draws are unchecked - row 2's rank, name and
value - and the second row's swatch with them. The minimap's 432 dots (one per scene shape) sit inside
`<g data-minimap="1">`, so the captured body is unbalanced - one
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
never ran are the same value, so the chip prints the nation's forecast where the truth is `0`. After T-015 an
`end-step` on the demo state moves p1 by 47 and p2 by 62, so no existing step nets zero and no test reaches the
path. And a zero-net state cannot prove the rule on its own: since T-015 the forecast and the settlement's net are
the same arithmetic, so a settlement that nets zero has a forecast of zero too, and the old line draws `0` as well.
The state that tells the two readings apart is another nation's `end-step` with this one selected: measured, p2's
settlement is accepted at `income.gold` 62, p1's balance does not move, and the chip draws **47** with the old line
and **0** with the rule below.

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
4. **Counts asserted so a body found empty cannot pass**, as O-3 wrote it: the exact per-panel rect counts -
   10 (strip), `1 + nations` (leaderboard: 3), 7 (card), 6 (actionBar), 6 (rail), `data-shapes + 2` (minimap: 434),
   1 (toast) - and, separately, each body's string count asserted greater than zero, so a panel with no strings
   cannot pass either. The toast is why the two assertions are separate: its body is one rect (its own background)
   and two strings, so a rect floor of two would fail a correct drawing. The leaderboard's strings are the one exact
   string count, because A1 requires them: `1 + 3 x nations` (7 on the demo's two nations). The strings, the hit
   rectangles, the panel-against-panel check and the viewport check stay as they are.
5. **O-15 in `src/ui/screen.mjs`**: the fallback is decided by what ran, not by the number -
   `const settled = outcomes.some((outcome) => outcome.ok && outcome.type === 'end-step')` and
   `const goldDelta = settled ? drawn.ledger.balanceOf(deltaPlayer) - goldBefore : null`. A step that nets zero
   prints `0`; a refused build prints the forecast as today, because no `end-step` was accepted, so A1 stays
   green. The case where another nation settled and the selected one did not is recorded in D-002.
6. **A test on the discriminating state** (O-1): `demoState()` with `{ type: 'end-step', playerId: 'p2' }` in the
   command list and p1 selected. The test first asserts the state discriminates - p2's settlement is accepted with
   `income.gold` 62, p1's balance is the same before and after, and p1's forecast is 47, which is not zero - and
   only then asserts the drawn chip's delta is `0`. The zero-net single-nation state (47 infantry on p1 at medium
   tax) stays as a second assertion that the balance truly did not move, with a comment that its forecast is 0 as
   well and that it proves nothing about the fallback on its own.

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
| A4 chip delta (A4) | p2's `end-step` with p1 selected draws `0` as the delta, after the test asserts p1's forecast is 47 and its balance did not move; a refused command still draws the forecast | restore `movement === 0 ? null : movement`: the chip draws `+47` where the balance moved 0 and the assertion fails. On the zero-net state that mutation stays green, which is why that state is not the test (O-1) |
| kept as they are | every string is a `<text>` with content and a position, every hit rect is inside its panel and the screen, no two panels intersect, everything is inside the viewport | the existing O-11 mutation, `layoutCard`'s contents 30 px above their panel |

Each mutation is run and reverted before the round is submitted, and `screen-arrangement.test.mjs`'s docstring
names them (task.md's rule).

## Acceptance mapping

- **A1** - the depth walk, the leaderboard's `1 + 3 x nations` strings, and the unclosed-body failure (step 1, 4).
- **A2** - every rect checked against its panel, the per-panel counts, and the identity over all 493 rects
  (steps 2, 3, 4).
- **A3** - the `translate(0,120)` mutation, both viewports, naming the minimap (step 2's transform-aware walk is
  what makes it bite; the mutation is run in the round).
- **A4** - the `settled` rule in `src/ui/screen.mjs` and the discriminating test (steps 5, 6), with the
  refused-command case still green.

## Risks

- **The identity is strict.** A future chrome rect drawn outside every panel group fails this file until someone
  names it in the allowlist and its count. That is the intended cost: the alternative is the blind spot this task
  exists to close, and the failure message says which rect and where.
- **The discriminating state depends on the demo's two nations.** It asserts p1's forecast is 47 and p2's
  settlement nets 62; if a later change moves either, the test fails on the assertion that the state discriminates
  rather than silently proving less - which is the behaviour O-1 asked for.
- **The minimap's `data-shapes + 2`** couples the test to the minimap drawing one dot per scene shape. If a later
  task changes that, the assertion must change deliberately, which is the point of counting it.
- **O-15's other-nation case** prints `0` rather than that nation's forecast. It is in D-002 with the reason, and
  the round will say so in the report so the reviewer can dispute it if it reads the criterion differently.
