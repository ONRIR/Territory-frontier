# T-004 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only
after verifying it. Every box needs at least one test that would fail without the work.

## Borders

- [ ] **A1** Every boundary between two tiles with different owners is drawn exactly once as one
      segment, and the outer edge of the map is drawn too; the drawn set equals the expected set
      computed independently, with no segment repeated and none missing.

## Nation labels

- [ ] **A2** Every nation whose territory is visible at the camera gets exactly one label carrying
      a colour swatch, its name and a value; the label is anchored on a tile that nation owns and
      lies inside its own territory and inside the visible rectangle; no nation with nothing on
      screen gets a label; and no two labels overlap at any supported viewport (844x390 landscape,
      390x844 portrait, and a zoomed-in camera chosen so at least one nation is fully off screen).

## Unit icons

- [ ] **A3** Land, sea and air icons are placed on tiles their nation owns - sea icons only on
      water on that nation's coast (a water tile with at least one neighbour the nation owns),
      land and air icons only on its land - by a deterministic rule: the same map and ownership
      produce the same placements, and a different seed produces different placements.
- [ ] **A4** Icons are culled with the map: an icon whose tile is outside the camera's visible
      rectangle is not drawn, and the drawn icon set equals the visible subset of the full set.

## Output

- [ ] **A5** Nothing remote and nothing copied: the built page and every source file it is built
      from reference no remote URL, no base64 data, no font file and no image file; every mark is
      drawn from path data defined in this repository; and the page is still byte-identical to
      what `demo/build.mjs` produces.

## Clarifications

- **A3**, 2026-12-07, at the operator's direction: "water that nation holds" is read as water on
  that nation's coast. The model refuses to give a player a water tile - `ownership.claim` and
  `ownership.setStart` both reject one - and `src/core/` is out of scope for this task, so the
  original wording could not be met at all: it would have produced a screen with no sea icons on
  it, which is the failure where every test passes and the owner sees nothing. The clarification
  makes the criterion say what it measures. Whether that is a clarification or a loosening is the
  Reviewer's call, not the Architect's.
- **A2**, 2026-12-07, at the operator's direction: "every nation" is read as every nation whose
  territory is visible at the camera. The criterion asks for a label anchored on a tile the nation
  owns and inside its own territory, and a zoomed-in camera can leave a nation no tile on screen at
  all, so the literal wording and the anchoring rule pull in opposite directions. The clarification
  mirrors A4, which already culls by the camera: a nation with nothing visible gets no label, and
  there is no edge-clamped pointer label. Whether that is a clarification or a loosening is the
  Reviewer's call.
