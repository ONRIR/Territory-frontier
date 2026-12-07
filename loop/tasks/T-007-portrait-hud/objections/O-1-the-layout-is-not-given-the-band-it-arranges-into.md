# O-1 - The layout is not given the band it arranges into

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-002's rectangles and D-001's cap are both measured from the top band the fitted map leaves, and the plan gives layoutHud no way to know it.

D-002 places the card, the leaderboard and the toast against the top band the fitted map leaves, and
D-001's cap is computed from that band (234 - 6 - 26 = 202). Every rectangle in D-002 is measured from
it: the card is 234 tall because the band is 234, and the toast sits at y 214 because the leaderboard's
142 and the gap leave it there. `layoutHud` receives `{ viewport }` today, imports nothing that knows
where the map is, and the plan gives it exactly one new argument, the row count. So the plan's central
measurement has no source inside the layout, and the arrangement as specified cannot be built from the
plan's stated interface. An implementer must either hardcode the numbers for 390x844 or invent an input
the plan does not describe - and the code round would then be reviewed against a plan that did not
state the design it was built to.

Evidence: layoutHud takes only a viewport, imports nothing that knows where the map is, and screen.mjs computes the fit one line after calling it.

- `src/ui/layout.mjs:358` - `export function layoutHud({ viewport } = {})`; its only import is
  `./snapshot.mjs` (`:28`). Nothing in it can reach the map or the fit.
- `src/ui/screen.mjs:87-88` - `const hud = layoutHud({ viewport });` then
  `const camera = fitCamera(map, viewport, DEMO.padding);`. The map rectangle is computed one line after
  the layout and thrown away as far as the layout is concerned.
- My own measurement at 390x844 with padding 8: the map is drawn at `8, 300.82, 374 x 242.37`, so the
  top band is 234.82 under the strip (300.82 - 60 - 6). D-001's cap of 202 and D-002's card of 234 are
  that number rounded down. No share in `SHARES` produces it: 234/844 is 27.7%.
- Hardcoding it is not a way out: `tests/adversarial/hud-screen.test.mjs:64-86` lays out 390x844 and
  requires every panel inside the viewport and no two intersecting, and a card 164 wide at x 34 with a
  leaderboard 180 wide at x 204 does not fit a 320-wide portrait viewport - so the gate forces a
  derivation the plan does not name.

Proposed fix: pass the fitted map rectangle (or the four band rects) into layoutHud from screen.mjs's existing fitCamera call, and derive the A2 test's bands from that same call.

Say in the plan that `layoutHud` takes the fitted map rectangle (or the four band rectangles) as well as
the row count, and that `screen.mjs` computes it once from the same `fitCamera`/`fitViewport` call the
scene uses, so the layout and the camera cannot disagree about where the map is. Then have the A2 test
derive the bands from that same call and assert the card's bottom and the toast's bottom against the top
band's bottom rather than against constants, so no number in the test or in D-002 can drift from the
fit. Add a line to D-001 saying the cap is the band's height minus the gap and the toast's minimum,
computed from the argument, and one saying the row count is clamped to eight because `drawHud` draws at
most eight.
