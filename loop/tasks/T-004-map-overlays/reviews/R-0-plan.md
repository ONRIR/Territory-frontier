# Review R-0-plan - T-004-map-overlays

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: 574087452e
Gate: 104/104 pass in my own worktree at the candidate (`node --test "tests/**/*.test.mjs"`): T-001,
T-002 and T-003's tests plus the seven adversarial tests I added in the T-003 review. There is no
overlay code yet, so it is a floor, not evidence for this plan.

Verdict: REJECT

## The A3 clarification, judged first because it was put to me

`5019f6c` changed A3 from "sea icons only on water that nation holds" to "water on that nation's
coast (a water tile with at least one neighbour the nation owns)", with a dated Clarifications
section. **That is a clarification, not a loosening, and I accept it.** Three reasons, each checked
against the files rather than taken from the commit message:

- The original wording is unsatisfiable, not merely awkward. `src/core/ownership.mjs` refuses a
  water tile in both `claim` (line 44) and `setStart` (line 70), so no nation can ever hold water,
  and `task.md` puts `src/core/` out of scope for this task. A criterion that cannot be met is not a
  standard; it is a wording that would have produced the screen the owner keeps describing - every
  test green, no sea icons on it.
- The replacement does not drop the sea icons or free them from the nation. It fixes which water
  they may occupy: water adjacent to that nation's own tiles. A test can compute that set from the
  map and the ownership without reading the placement code, so the criterion stays falsifiable.
- It is narrower in one respect that matters: under the old words a sea icon could sit anywhere on
  water the nation held, and under the new ones it must touch the nation's own coast. The new
  wording constrains the drawing more tightly against the map, not less.

The criterion still has a gap the plan has to close, and it is O-3 below: a water tile can border
two nations' coasts at once, and A3 does not say whether both may place an icon there.

## What changed since the previous round

First round of this task. Read at HEAD: `plan.md` revision 1, `task.md`, `acceptance.md` as
clarified at `5019f6c`, the seven decisions, `docs/design/game-design.md` (unchanged, `b286934`,
same sha256), the loop spec, and `docs/protocol/roles/reviewer.md`. The base this task builds on is
T-003's finished work: `src/ui/` with `screen.mjs` and `draw.mjs`, and a page built through
`demoScreen(demoWorld(DEMO))`.

## What I checked

- Every criterion against the plan's named tests, one at a time: A1 to A5 each have a test whose
  name states the property, and the acceptance mapping agrees with the test plan on all five.
- A1's construction: the edge set is walked in three directions from each tile, so an edge can be
  visited once by construction, and the test recomputes the set from the owners on both sides. That
  is the right shape for "exactly once, none missing".
- A1's geometry: a second test compares segment endpoints with the vertices `buildScene` draws, so
  a border cannot drift from the tiles it separates. That is the check I would have asked for.
- A3 against the model: coastal water is computable from `map.tiles` and `ownership.ownedTiles`,
  and the ratio rule plus a seeded hash gives both halves of the criterion (same inputs, same
  placements; different seed, different placements). D-004 also settles where the seed comes from -
  the map's own - so the page is stable without a new constant.
- A4 against the plan: icons go through `visibleTiles`, which is the same culling the tiles use, so
  "the drawn set equals the visible subset" holds by construction. Borders are not culled per
  segment, and D-005 states that asymmetry rather than hiding it; A4 speaks only of icons, so the
  reading is sound.
- A5 against the shapes: every mark is a `<line>`, a `<path>` or a `<text>`, no image, no data URI,
  no font, and the page stays the build's own output.
- The plan's own scope statement against `task.md`, which is where O-1 comes from.

## Findings

**O-1 - the plan changes T-003's HUD modules, which `task.md` puts out of scope, and says it does
not (major, OPEN, blocking).** The approach composes the overlay by changing
`src/ui/draw.mjs`'s `drawScreen` signature and by building the overlay inside
`src/ui/screen.mjs`'s `demoScreen`. Those are the two modules T-003 built, and `task.md`'s
out-of-scope list reads "Any change to `src/core/`, to T-002's modules beyond what an overlay
needs, or to T-003's HUD" - the allowance for "what an overlay needs" attaches to T-002's modules
only. The plan's own "Not doing" then says "No change to the HUD's composition, panels, or the
landscape/portrait layout T-003 settled", which its approach contradicts. Either the touch is
allowed and the words change, or the composition moves. Fix in
`objections/O-1-the-plan-changes-t-003s-hud.md`.

**O-2 - A2 says every nation gets a label at a zoomed-in camera, and the plan's own placement rule
cannot do that for a nation with nothing on screen (major, OPEN, blocking).** D-002 requires a
label's box to lie inside the nation's own tiles *and* inside the visible rectangle, and its test
runs one zoomed-in camera. A camera zoomed past a nation's territory leaves that nation no tile on
screen, so "every nation gets exactly one label" and "the label lies inside its own territory" pull
in opposite directions, and the plan does not say which gives. Fix in
`objections/O-2-a2-at-a-zoomed-camera.md`.

**O-3 - a water tile on two nations' coasts has no stated owner for its sea icons (minor, OPEN).**
A3, as clarified, allows a sea icon on "a water tile with at least one neighbour the nation owns".
A tile can border two nations' coasts, so both nations are entitled to place a sea icon there, and
the plan's D-004 says nothing about it: two icons could be drawn on the same tile, or the same tile
could be counted in both nations' coastal sets so that "the drawn set equals the expected set" has
two possible answers. Fix in `objections/O-3-shared-coastal-water.md`.

## Notes, not objections

- D-001 treats an owned tile next to an unowned one as a boundary, which draws a border around
  every unowned patch of land as well as between nations. A1 says "two tiles with different
  owners", which can be read either way; the plan's reading is stated, it draws more than the
  narrow reading would, and the map is mostly owned in the demo, so I am not objecting - but the
  owner will see a border wherever his territory meets neutral ground, and that should be intended.
- The plan's ratios give the demo's 40-tile nations five land icons, six sea icons on their coasts
  and three air icons. That is a density worth rendering and looking at before the code round is
  submitted; the plan says it will.
- The label's height is one hex row and its widths are 1, 2 and 3 hex columns. At 844x390 with two
  nations that is comfortable; at portrait with eight nations it is the case to watch, and the
  test covers it.

## Evidence

- Gate: 104 tests, 104 pass, 0 fail, in `.worktrees/reviewer` at `574087452e`.
- The water refusal: `src/core/ownership.mjs`, `claim` line 44 and `setStart` line 70 both return
  `{ ok: false, reason: 'tile ... is water' }`.
- The scope line: `task.md`, "Out of scope", bullet one, quoted above; the plan's approach at
  "Approach in one paragraph" and its module APIs section, and its "Not doing" bullet four.
- A2's words: `acceptance.md` A2, "no two labels overlap at any supported viewport (844x390
  landscape, 390x844 portrait, and a zoomed-in camera)", read with D-002's containment rule and its
  test bullet "run at 844x390, 390x844 and a zoomed-in camera".

Acceptance: nothing ticked. There is no overlay code yet.
