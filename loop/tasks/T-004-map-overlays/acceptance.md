# T-004 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only
after verifying it. Every box needs at least one test that would fail without the work.

## Borders

- [ ] **A1** Every boundary between two tiles with different owners is drawn exactly once as one
      segment, and the outer edge of the map is drawn too; the drawn set equals the expected set
      computed independently, with no segment repeated and none missing.

## Nation labels

- [ ] **A2** Every nation on the map gets exactly one label carrying a colour swatch, its name
      and a value; the label is anchored on a tile that nation owns and lies inside its own
      territory; and no two labels overlap at any supported viewport (844x390 landscape,
      390x844 portrait, and a zoomed-in camera).

## Unit icons

- [ ] **A3** Land, sea and air icons are placed on tiles their nation owns - sea icons only on
      water that nation holds, land and air icons only on its land - by a deterministic rule: the
      same map and ownership produce the same placements, and a different seed produces different
      placements.
- [ ] **A4** Icons are culled with the map: an icon whose tile is outside the camera's visible
      rectangle is not drawn, and the drawn icon set equals the visible subset of the full set.

## Output

- [ ] **A5** Nothing remote and nothing copied: the built page and every source file it is built
      from reference no remote URL, no base64 data, no font file and no image file; every mark is
      drawn from path data defined in this repository; and the page is still byte-identical to
      what `demo/build.mjs` produces.
