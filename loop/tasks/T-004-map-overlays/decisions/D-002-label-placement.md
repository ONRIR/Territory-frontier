# D-002 - A label goes inside its own territory, and the rule that puts it there

Status: ACCEPTED - T-004-map-overlays reached DONE at candidate fc8ebc13, gate PASS (pass=117 fail=0, `loop/tasks/T-004-map-overlays/gate/gate-r1-main.log`)
Decided by: architect

A2 asks for one label per **visible** nation - the criterion was clarified to those words at the
operator's direction, mirroring A4's culling - anchored on a tile that nation owns, inside its own
territory, with no two labels overlapping at any supported viewport. A nation with no tile in the
camera's visible rectangle gets no label at that camera: there is no edge-clamped pointer label, and
if the owner ever wants every nation labelled at every zoom, that is a design change rather than a
placement rule. The anchor tile alone cannot carry the
box - at 844x390 a hex is 13.6 pixels across and the label is about sixty - so "inside its own
territory" is read as the box lying wholly inside the nation's tiles: all four corners inside a
tile the nation owns.

Placement, in full:

1. Nations are placed in leaderboard order, largest value first, so the biggest nation gets the
   pick of its territory.
2. A nation's candidate anchors are its own **visible** tiles, ordered by distance from the
   centroid of its territory, then by `q`, then by `r`. A nation with none is not labelled.
3. At each candidate the box is tried at three widths - three hex columns, two, then one - and is
   accepted at the first that lies entirely inside the nation's tiles, inside the visible
   rectangle, and clear of every label already placed.
4. If no candidate is accepted, the label is placed at the anchor at the smallest width and
   counted in `stats.flaggedLabels`.

Step 4 is a safety net, not a plan: the test asserts `flaggedLabels === 0` at 844x390, at 390x844
and with a zoomed-in camera chosen so at least one nation is fully off screen, so a fallback that
starts being used is a failing test rather than a label quietly drawn in the wrong place.

## What the code round changed, and why (2026-12-07)

Three changes, each one from looking at the rendered page rather than from a test:

- **The box is one hex row tall, or 22 pixels where a hex row is shorter.** At 390x844 the fitted
  camera's hex is 8.81 pixels, so one hex row is 17.6 - less than two 9-pixel lines, and the name
  and the value sat on top of each other. The minimum height is the smallest change that makes the
  label readable at the portrait viewport; the landscape box is unchanged at 27.2.
- **The name has the whole width of the box and the swatch shares the second line with the value.**
  With the swatch on the left of both lines the name had 23.8 pixels for six characters at 390x844
  and was squeezed to about 60% of its natural width - legible in a crop, not at arm's length. On
  its own line the name is at its natural width at both viewports, and the swatch still reads as
  the nation's colour beside the number.
- **Icons are drawn before labels.** The first render put an icon on top of a label's swatch and hid
  it. A nation's name and size must never be covered, so labels come last in the fragment; an icon
  under a label is still drawn, it is simply read second.

The three cameras and `flaggedLabels === 0` are unchanged: the tests still assert one label per
visible nation, inside its own territory and the visible rectangle, with no overlaps.
