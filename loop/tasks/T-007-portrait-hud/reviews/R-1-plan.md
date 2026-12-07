# Review R-1-plan - T-007-portrait-hud (plan, revision 2)

Round: 1
Candidate: 77669b57d0
Verdict: APPROVE

Both objections are answered in the artifacts, not only in the responses, and the answers change the
design rather than the wording. I re-derived every number in the revised plan from the code, and the
interface it now describes is one the layout can actually be built to.

## What changed since the last turn

- `plan.md` is revision 2, and `D-001`, `D-002` and `D-003` are rewritten: the layout is given the
  fitted map rectangle, the row count is clamped to eight, every rectangle is derived from the band
  and the panel minimums, and the side bands are recorded as 1,939 each.
- Both objection files carry an `## Architect response` and accept the finding.
- `docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md`, `roles/reviewer.md`,
  `implementation.md` and `AGENTS.md` are byte-identical to what I read last turn; nothing in `docs/`
  has changed since `1d8acba`.
- No new `orchestrator:` commit landed on `main` this round; the last one, `bd547e1`, I verified in
  `R-0-plan.md` and nothing has touched a protected path since.

## O-1 - answered

The plan now names three functions, all in `src/ui/`: `fittedMapRect({ map, camera, viewport })`,
`mapBands({ viewport, mapRect })`, and `layoutHud({ viewport, rows, mapRect })` with `rows` clamped to
1..8. D-001's cap is `inner.h - GAP - MINIMUMS.toast[1]` with `inner` the top band below the strip,
and D-002's rectangles are derived from the band's height and the panel minimums; the 390x844 numbers
are described as what those formulas produce, not as inputs. `screen.mjs` computes the camera first
and passes the rectangle to both the scene and the layout.

I checked the one claim that has to be exactly right for this to work, that `fittedMapRect` describes
what the scene draws: `src/render/scene.mjs:44-45` shifts by `dx = viewport.width / 2 -
camera.center.x` and `dy = viewport.height / 2 - camera.center.y`, and `:49` builds the polygons at
`{ size: camera.size }`. That is the formula the plan states, so the layout and the drawing share one
definition of where the map is, and the A3 test compares the drawn tile extent against it.

The row clamp is in, for the reason I gave: `drawHud` draws at most eight.

## O-2 - answered

D-003 and the plan's table both say the side bands are 8 x 242.37 = 1,939 square pixels each, with the
margin to A2's threshold stated as 61 pixels, and the A2 test derives them with `mapBands` rather than
reading a width out of the record. My own numbers agree: `fitViewport` puts the map's left edge at
exactly x = 8, so both side bands are 8 wide.

## The numbers, re-derived

- Today at 390x844: leaderboard `262,66,128x253`, card `0,554,160x211`, toast `210,593,180x51`, rail
  `0,66,28x482`. Top band 117,318 sq px at 51.2% covered, bottom at 70.4% - the plan's table matches
  what I measure, including the rail's 135 square pixels where it crosses into the bottom band.
- After: the top band holds the strip, the rail, the card `34,66,170x234.82`, the leaderboard
  `210,66,180x142` and the toast `210,214,180x86.82`. That is 111,081 of 117,318, 94.7%, and no two
  panels intersect: the card ends at x 204, the right column starts at 210, and the card's and toast's
  bottoms sit exactly on the band's 300.82 edge.
- A1's two cases: with two rows, inner 134, title 14, rows share 120 into 59 each with the last row
  ending exactly at the panel's inner bottom, so nothing is empty below it and 142 is under the
  mockup's 253. With eight rows the cap is 202.82, the row height floors to 20, and 6.82 pixels are
  left under the last row - inside the one row A1 allows. The formulas in D-001 reproduce both.

## A1, A2, A3 as the plan now tests them

- A1: three cases with the fitted rectangle passed in, the leaderboard's bottom asserted above the
  toast's top, and landscape asserted against T-003's shares.
- A2: bands from `mapBands`, each measured against the panel rectangles, the top band at or above 90%,
  the card's and toast's bottoms inside the band, and the set named on D-003's `Bands named:` line
  equal to the set that is not covered. That is the criterion, including its "a reason cannot be given
  for a band that is in fact used" half.
- A3: the page's drawn tile extent equals `fittedMapRect`, landscape panel rectangles equal T-003's,
  and the no-rectangle fallback is pinned to T-003's own portrait rectangles.

## Notes, not objections

- **The fallback is honest and I will close its blind spot myself.** `mapRect` is optional and a
  layout given none falls back to T-003's portrait arrangement, which is why the adversarial sweep -
  my file, and it calls `layoutHud` without a rectangle - still means something. The cost is that the
  sweep's portrait pass now exercises the fallback rather than the live arrangement. At the code round
  I will extend `tests/adversarial/hud-screen.test.mjs` to pass a fitted rectangle at 390x844 and at
  one narrow portrait, so the live path is swept as well; that is my file and it needs nothing from
  the Architect.
- **A 320-wide card is 100 wide, below the 160 its own minimum declares.** The plan states this
  plainly instead of hiding it, and the alternative - a card that overflows the screen - is worse. If
  a narrow portrait ever becomes a target rather than a robustness case, the fallback arrangement is
  the ready answer, since it is T-003's layout and it already fits.
- **The card's bottom edge sits exactly on the map's top edge** at 390x844. That is what "fills the
  band" means, and A3 forbids moving the map to make room, so the render is where I will judge whether
  it reads as composed or as touching. Not a plan defect.

## Objections

Both closed: `O-1` and `O-2` are `RESOLVED` with the evidence above.
