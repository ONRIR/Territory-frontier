# T-007 plan - portrait composition: the leaderboard's height and the bands

Revision 3, 2026-12-07. Revision 1 was rejected on O-1 and O-2; both are answered in their own
files and both change this plan. The code round was rejected on the code-round O-1 - the panels'
contents leaving their panels when the band is short - and revision 3 answers it: the banded
arrangement is gated on the contents fitting, and the cap leaves the toast the height its two lines
need. Candidate worktree `.worktrees/architect`.

## What changed in revision 2

- **The layout is given the map's rectangle** (O-1). `layoutHud` takes the fitted map rectangle and
  the row count, `screen.mjs` computes the rectangle once from the same camera the scene is drawn
  with, and D-001's cap and D-002's rectangles are derived from it. No number in this plan is a
  390x844 constant any more: the table below is what the formulas produce at that viewport, kept as
  a check on them, not as an input.
- **The side bands are both 8 wide** (O-2). They are 8 x 242.37 = 1,939 square pixels each; the
  revision 1 record had the left one at 7 and 1,694, which a centred fit cannot produce. The A2 test
  computes them from the fit rather than from this plan.

A1 and A3 were found sound and are not reworked, and the reviewer measured the code round's A1, A2
and A3 as met; only the contents fitting their panels was missing.

## What changed in revision 3 (the second code round)

- **The cap leaves the toast what its own lines need.** `CONTENT_MINIMUMS.toast` is 40 - 6 pixels of
  padding, a 12-pixel title, 2, a 14-pixel detail line and 6 again - instead of the declared 26 that
  clipped the detail line at eight rows. At 390x844 the cap becomes 188.82, so eight rows are 19
  apiece with 0.82 left under the last one, and the toast is 40 with both lines inside it.
- **The banded arrangement is gated on the contents, not on a table of heights.** Every box the
  seven panels lay out is checked against the panel that owns it; if any leaves, the layout is
  T-003's. Measured: at 390x844 the rail's fifth label ends 0.82 inside the panel, so it is banded;
  at 375x667 it ends 14.82 outside and at 320x568 22.5 outside, so both fall back to T-003's
  arrangement, which is clean at those sizes.
- **The missing check is now a test:** every box inside its own panel at 390x844 with two and eight
  rows, at 375x667 and at 320x568, plus the fallback asserted to be T-003's rectangles at the two
  narrow viewports and the control case that 390x844 is still banded.

## What the task asks for

T-003's O-8: in portrait the leaderboard reserves the mockup's 30% height and, with two nations,
leaves about 179 pixels of blank panel, and the chrome does not use the bands the map's contain-fit
leaves. The camera is not this task's - the map's fitted rectangle stays exactly what T-002's fit
returns - so the work is the HUD's: how tall the leaderboard is, and what sits in the bands.
Landscape is T-003's and does not move.

## The interface this needs

Three functions, two of them new and all three in `src/ui/` (`src/render/` is out of scope for this
task, so nothing is added to the fit or the camera):

- **`fittedMapRect({ map, camera, viewport })`** - the rectangle the map is actually drawn at: the
  map's bounds at the camera's size, shifted by the same `viewport/2 - camera.center` the scene
  shifts by. It takes the camera the scene already uses, so the layout and the drawing cannot
  disagree about where the map is.
- **`mapBands({ viewport, mapRect })`** - the four bands the map leaves: `top`, `bottom`, `left`,
  `right`, each a rectangle. The layout arranges into them and the A2 test measures them, from the
  same function, so there is one definition of a band in the code.
- **`layoutHud({ viewport, rows, mapRect })`** - `rows` is the number of leaderboard rows to lay out,
  clamped to 1..8 because `drawHud` draws at most eight; `mapRect` is the fitted rectangle.

`screen.mjs` computes the camera once, derives the rectangle from it, and passes both to the scene
and the layout. Today it calls `layoutHud` one line before `fitCamera`, which is why the layout
cannot see the map; that order is what changes.

`mapRect` is optional, and a layout given no rectangle falls back to T-003's portrait arrangement
(30% leaderboard, card at the bottom) because there is no band to arrange into. `screen.mjs`, the
only production caller, always passes one, and a test pins the fallback to T-003's own rectangles so
it cannot drift. The adversarial viewport sweep is not mine to change and calls `layoutHud` without
a rectangle; the fallback is what keeps it meaningful.

## What the screen does today, measured

At 390x844 with the demo's padding of 8, the camera fits the map to x 8, y 300.82, 374 x 242.37. The
bands that leaves, and what covers them now:

| Band | Size | Area | Covered today, inside the band |
|---|---|---|---|
| top | 390 x 300.82 | 117,318 | 51.2% (strip 23,400, rail 6,575, leaderboard 30,056) |
| bottom | 390 x 300.82 | 117,318 | 70.4% (card 33,760, action bar 23,360, minimap 16,100, toast 9,180, rail 135) |
| left | 8 x 242.37 | 1,939 | 100% - the rail spans it from top to bottom; under A2's 2000-pixel threshold anyway |
| right | 8 x 242.37 | 1,939 | 7.5% - the leaderboard's bottom 18.2 pixels reach into it; under the threshold too |

The leaderboard is 253 tall - 30% of 844 - and with two nations its content is 78: a title, two rows
of 27 and the padding. That is the 175 pixels of blank panel O-8 measured.

## Approach

Three changes, and nothing else.

1. **The leaderboard's height comes from its rows** (D-001): as tall as its title and rows need at the
   natural row height, floored by the 142 `layout.mjs` already declares, capped by what the top band
   leaves for the toast under it, with the rows sharing the height. The cap and the floor are both
   computed from the band the layout is handed.
2. **The bands are arranged** (D-002): the nation card and the toast move into the top band beside
   the leaderboard, and the card and the leaderboard widen to fill it. The minimap and the action
   bar stay where T-003 put them. Measured after: the top band is 94.7% covered.
3. **Nothing about the map changes** (A3): no camera, no fit, no crop, no letterbox. The page draws
   the rectangle `fittedMapRect` returns, and every landscape panel is where T-003 put it.

The bottom band stays open, and D-003 names it with the measurement that says why.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The portrait leaderboard's height is `clamp(content(rows), 142, cap)` with the rows sharing it, where `content(n) = 8 + 12 + 2 + 27n + 2(n-1)` and `cap = inner.h - GAP - CONTENT_MINIMUMS.toast` where `inner` is the top band below the strip, both from the band the layout is given, and the row height is `floor((inner.h - 14 - 2*(n-1)) / n)`. `rows` is clamped to 8. |
| D-002 | The top band holds the strip, the rail, the nation card, the leaderboard and the toast, all sized from the band's own height and the panel minimums; the bottom band keeps the minimap and the action bar. Chosen by measurement against the alternative. |
| D-003 | The bottom band is the one left open, at 33.6%, with the alternative arrangement measured and rejected. It carries the machine-readable line the A2 test reads. |

## Test plan

`tests/unit/hud-layout.test.mjs` gains three tests and keeps its existing ones:

- **A1**: at 390x844 with two rows the leaderboard is 142 tall - the floor, shorter than the
  mockup's 253 - with rows of 59 and nothing empty below the last row; with eight rows
  it is the cap (188.82) with rows of 19 and the toast's 40 under it, and the eight row boxes are
  inside it; at 844x390 its rectangle
  is exactly T-003's, computed from the shares. Each case passes the fitted rectangle in, derived
  from `fitCamera`, and asserts the leaderboard's bottom is above the toast's top.
- **A2**: the bands come from `mapBands` on the rectangle `fitCamera` + `fittedMapRect` give, and
  each is measured against the panel rectangles: the top band is at least 90% covered, the left and
  right bands are under the 2000-pixel threshold, the card's and the toast's bottoms are inside the
  top band, and the set of bands named in D-003 - read from its `Bands named:` line - is exactly the
  set that is not covered.
- **A3**: at 390x844 the drawn map rectangle, taken from the page's own tile polygons, equals
  `fittedMapRect`; at 844x390 every panel rectangle equals what T-003's shares give; and a layout
  given no rectangle falls back to T-003's portrait rectangles.

Two cases beyond the criteria, both under the same file: at 320x568 the layout is inside the
viewport, no two panels intersect, and the leaderboard's height is the cap with the toast's 26
pixels under it; and `layoutLeaderboard`'s row height is the panel's own height divided by the row
count, so a panel that grew cannot leave a row-sized hole.

`tests/unit/hud-draw.test.mjs` gains the A3 page half: `demoScreen` at both viewports, the map's
drawn extent compared with the fit, and the HUD's panel fills at the same rectangles the layout
returns, so the drawing cannot drift from the layout.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | hud-layout "the leaderboard is as tall as its rows need at 390x844, and T-003's height at 844x390" |
| A2 | hud-layout "every band the map leaves is covered by chrome or named in D-003" |
| A3 | hud-layout and hud-draw "the map is drawn at the rectangle the fit returns, and landscape does not move" |

## Risks, and what is done about it

- **A layout that breaks at another viewport.** Every rectangle is derived from the band and the
  panel minimums, not from 390x844, and the banded arrangement is only taken when the panels' own
  contents fit their panels - the check that O-1 of the code round showed was missing. A band too
  short for them gets T-003's arrangement, which is clean at those sizes. The existing sweep measures
  two viewports, 844x390 and 390x844, and it calls `layoutHud` without a rectangle, so it takes the
  fallback path; the narrow viewports, 375x667 and 320x568, are covered by this task's own tests, for
  contents inside panels as well as rectangles inside the viewport.
- **A decision file that drifts from the test.** D-003 carries the `Bands named:` line the test
  parses, so a band named in one and not the other fails the gate.
- **A caller that forgets the rectangle.** The page is the only production caller and the A3 page
  test asserts the drawn map is at the fitted rectangle; a page that forgot would draw T-003's
  layout and fail.
- **Landscape moving.** Its rectangles are computed by the shares and asserted against T-003's own
  numbers; only the portrait branch changes.

## Not doing

No new panel, no new data, no interaction, no artwork, no change to `src/core/` or `src/render/`,
and no camera, fit, crop, zoom or letterbox change. The landscape composition stays exactly as T-003
settled it.
