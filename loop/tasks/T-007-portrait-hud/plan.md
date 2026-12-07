# T-007 plan - portrait composition: the leaderboard's height and the bands

Revision 1, 2026-12-07. Candidate worktree `.worktrees/architect`.

## What the task asks for

T-003's O-8: in portrait the leaderboard reserves the mockup's 30% height and, with two nations,
leaves about 179 pixels of blank panel, and the chrome does not use the bands the map's contain-fit
leaves. The camera is not this task's - the map's fitted rectangle stays exactly what T-002's
`fitViewport` returns - so the work is the HUD's: how tall the leaderboard is, and what sits in the
bands. Landscape is T-003's and does not move.

## What the screen does today, measured

At 390x844 with the demo's padding of 8, `fitViewport` puts the map at x 8, y 300.82, 374 wide and
242.37 tall. The bands that leaves, and what covers them now:

| Band | Size | Area | Covered today |
|---|---|---|---|
| top | 390x300 | 117,000 | 51.2% (strip 23,400, rail 6,552, leaderboard 29,952) |
| bottom | 390x300 | 117,000 | 70.5% (card 33,760, action bar 23,360, minimap 16,100, toast 9,180, rail 112) |
| left | 7x242 | 1,694 | 100% (rail) - under the 2000-pixel threshold, so not a band A2 counts |
| right | 8x242 | 1,936 | 7.4% - also under the threshold |

The leaderboard is 253 tall - 30% of 844 - and with two nations its content is 78: a title, two rows
of 27 and the padding. That is the 175 pixels of blank panel O-8 measured.

## Approach

Three changes, and nothing else.

1. **The leaderboard's height comes from its rows** (D-001). Portrait only: the panel is as tall as
   its title and its rows need at the natural row height, floored by the 142 `layout.mjs` already
   declares and capped by what the top band leaves for the toast under it, and the rows share the
   height that results. `layoutHud` gains one argument, the number of rows, and `screen.mjs` passes
   the nation count; landscape ignores it and keeps the mockup's share.
2. **The bands are arranged** (D-002). The nation card and the toast move into the top band, beside
   the leaderboard, and the card and the leaderboard widen to fill it. The minimap and the action bar
   stay where T-003 put them. Measured after: the top band is 93.3% covered.
3. **Nothing about the map changes** (A3). No camera, no fit, no crop, no letterbox: the page draws
   the same rectangle `fitViewport` returns, and every landscape panel is where T-003 put it.

The bottom band stays open, and D-003 names it with the measurement that says why.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The leaderboard's portrait height is `clamp(content(rows), 142, cap)`, with rows sharing it. The natural row height is 27 because that is the height at which eight rows fill the mockup's own 30% share (8x27 plus gaps and title is 252, against 253), and 142 is the floor T-003 declares. `cap` is the top band minus the gap and the toast's own minimum, so the two never collide. |
| D-002 | The top band holds the strip, the rail, the nation card (164 wide), the leaderboard (180 wide) and the toast (180 wide, under the leaderboard); the bottom band keeps the minimap and the action bar where they are. Chosen by measurement: this is the arrangement that gets a band past 90% without growing a panel beyond what its content uses. |
| D-003 | The bottom band is the one left open, and why - with the alternative arrangement measured and rejected. It carries the machine-readable line the A2 test reads, so the set named and the set uncovered cannot drift apart. |

## Test plan

`tests/unit/hud-layout.test.mjs` gains three tests and keeps its existing ones:

- **A1**: at 390x844 with two rows the leaderboard is 142 tall - the floor, and shorter than the
  mockup's 253 - with no more than one row's worth of empty panel below the last row; with eight
  rows it is at least eight rows of 20 and at most 253, and the eight row boxes are inside it; at
  844x390 its rectangle is exactly T-003's, computed from the shares.
- **A2**: the bands are computed from `fitViewport` at 390x844, and each is measured against the
  panel rectangles: the top band is covered to at least 90%, the left and right bands are under the
  2000-pixel threshold, and the set of bands the decision file names - read from D-003's
  `Bands named:` line - is exactly the set of bands that is not covered.
- **A3**: at 390x844 the drawn map rectangle, taken from the page's own tile polygons, is the
  rectangle `fitViewport` returns; at 844x390 every panel rectangle equals what T-003's shares give.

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

- **A layout that breaks at another viewport.** `layoutHud` is called with a sweep of viewports by
  `tests/adversarial/hud-screen.test.mjs`, and a height that depends on content can overflow a small
  one. The cap and the floor are both clamped to the band, and the sweep runs before the submit.
- **A decision file that drifts from the test.** D-003 carries the `Bands named:` line the test
  parses, so a band named in one and not the other fails the gate rather than passing quietly.
- **A row count the page never passes.** `layoutHud` keeps a default, and the test asserts the
  demo's own path passes the nation count, so a page that forgot it would lay out for the wrong
  number of rows and fail the drawn-rectangle test.
- **Landscape moving.** Its rectangles are computed by the shares and asserted against T-003's own
  numbers; the portrait branch is the only one that changes.

## Not doing

No new panel, no new data, no interaction, no artwork, no change to `src/core/` or `src/render/`,
and no camera, fit, crop, zoom or letterbox change. The landscape composition stays exactly as T-003
settled it.
