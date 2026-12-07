# Plan - T-006-label-overlap (revision 1, round 0)

One coordinate space in the label overlap guard, and a fixture that fails while it does not hold.

## Understanding

`nationLabels` places nations in leaderboard order. For each one it tries candidate anchors and
accepts the first box that lies inside that nation's own tiles, inside the visible rectangle and
"clear of every label already placed". The last of those three is the guard, and it compares
`other.box` - the box as it was pushed into `placed`, which is the *screen* box - with `candidate`,
which `tileCenter` produced in *world* coordinates. The two are separated by the camera shift:
145.2 pixels horizontally and 21.6 vertically at 844x390 on the demo, and more at 390x844.

## What the measurement changed about the finding

O-6 said the guard is inert. Measured, it is worse: it is wrong in both directions
(`evidence/guard-in-mixed-space.txt`).

- **It misses real overlaps.** On a 14x9 map whose columns alternate p2,p2,p1,p1, both nations get
  a label with `flagged` 0 and the two boxes are drawn on top of each other (p2 at 6,5 and p1 at
  5,4). Nothing in the suite fails today.
- **It invents overlaps.** On the demo at 844x390 it rejects p2's candidates at 12,14 and 12,15 -
  p1's *screen* box, 357..428 by 273..300, intersects those candidates in *world* coordinates,
  412..483 by 272..299 - and pushes the label out to 12,11. The invented rejection looks like the
  guard working, which is why it survived a review round.

So the fix has two visible consequences, and the plan states both: an interleaved map stops drawing
overlapping labels, and the demo's p2 label moves from 12,11 to 12,14, which is the placement the
guard was wrongly refusing.

## Approach

`placed` keeps the box exactly as the search computed it, in world coordinates. The shift is applied
once, when the label is emitted, to a copy. Nothing else in the function changes: the candidate
order, the three widths, the containment test, the visible-rectangle test, the `flagged` fallback
and the label's shape all stay as T-004 left them.

The fixture is a small map built in the test: a 14x9 offset grid of plains, all owned, columns
assigned by a period-4 pattern of `p2, p2, p1, p1`, a camera at size 10 over the middle of it and a
900x420 viewport. Both nations then have acceptable boxes in the same place, which is the only
configuration in which the guard has anything to decide.

**A1's words and this fixture.** A1 says the map's territories "interleave - a checkerboard of owned
tiles". The fixture interleaves - two columns of one nation between two columns of the other - but
it is not a checkerboard, and D-002 measures why one cannot work: with a three-column box's corners
on tiles of mixed parity neither nation finds an acceptable box, both fall back, and the guard is
never asked. The operator amended A1's wording at `1d8acba` to ask for interleaving close enough that
the two nations' label boxes genuinely compete, naming this column pattern as the map that
demonstrates it and recording why parity cannot. The plan and the criterion now say the same thing,
and D-004 records the three runs that measure the fixture: before the fix it reports the overlapping
pair, with the guard disabled it reports it again, and with the fix both boxes are disjoint.

## Decisions

| Id | Decision |
|---|---|
| D-001 | `placed` holds world boxes and the shift happens at output, rather than building candidates already shifted. Both give one space; this one keeps the placement arithmetic - containment, the visible rectangle, the centroid distances - in the coordinates those tests are written in, and it touches one line. Building shifted candidates would have moved four expressions into screen space and made the `flagged` fallback's box the only world box left. |
| D-002 | The fixture is a column pattern, not a checkerboard. A checkerboard was tried first and measured: with the corners of a three-column box landing on tiles of mixed parity, neither nation finds an acceptable box at all, so both fall back to the `flagged` placement and the guard is never asked. Columns of two make each nation's band wide enough to hold a box and put the two bands' boxes on top of each other. |
| D-003 | What "nothing else moves" means here, measured rather than assumed: the border layer and the icon layer of the demo's page are byte-identical before and after, because the fix is inside `nationLabels`; the label layer moves exactly where the guard was inventing a rejection. A2 is written that way, and the test holds a hash of each of those two layers at both viewports, taken from the code before the fix. |

## Test plan

`tests/unit/overlay-labels.test.mjs` gains two tests:

- "A1: two nations whose territories interleave get boxes that do not overlap" - the fixture above;
  asserts both nations are labelled, `flagged === 0`, every pair of boxes disjoint, and each box
  still inside its own nation's tiles and the visible rectangle. This is the test that fails today:
  on the current code it reports the overlapping pair `p2@6,5` and `p1@5,4`.
- "A2: the border and icon layers of the demo are unchanged at both viewports" - the sha256 of the
  border layer and of the icon layer of `overlayToSvg`'s output at 844x390 and at 390x844, compared
  with constants recorded from the pre-fix commit `fc8ebc1`, with a comment saying how to update
  them if a later task changes borders or icons on purpose.

`tests/unit/overlay-page.test.mjs` is not touched: it already asserts the page is the build and
that the labels print the leaderboard's names, which is the property the demo's moved label has to
keep.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | overlay-labels "two nations whose territories interleave get boxes that do not overlap", with the before-and-after result recorded in `evidence/guard-in-mixed-space.txt` |
| A2 | overlay-labels "the border and icon layers of the demo are unchanged at both viewports", plus the existing T-004 test files passing unchanged |

## Risks, and what is done about it

- **A fix that only moves the bug.** The fixture is the proof: it fails on the code before the fix
  and passes after, and the same fixture run with the guard removed entirely (candidates accepted
  without the overlap test) fails again, so the test is measuring the guard and not the ordering.
- **A golden hash that hides a real change.** The hash covers the border and icon layers only, which
  the fix does not touch; a later task that changes them on purpose updates the constant in the same
  commit that changes them, and the comment says so.
- **A fixture that stops exercising the rule.** The test asserts both nations are labelled and
  `flagged === 0` before it asserts disjointness, so a fixture that degenerated into two fallback
  labels fails on the first assertion rather than passing on the second.

## Not doing

- No change to the placement rule, the box sizes, the label's layout, its words, the borders, the
  icons, the ratios, the culling, the camera, the fit or the chrome.
- No change to `src/core/`, to T-002's modules or to T-003's HUD.
- No new module: the fix is in `nationLabels` and the tests are in the file that already tests it.
