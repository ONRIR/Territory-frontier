# D-002 - A label goes inside its own territory, and the rule that puts it there

Status: PROPOSED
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
