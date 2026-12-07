# D-008 - An icon sits on a dark disc, because a bare mark vanishes on its own colour

Status: ACCEPTED - T-004-map-overlays reached DONE at candidate fc8ebc13, gate PASS (pass=117 fail=0, `loop/tasks/T-004-map-overlays/gate/gate-r1-main.log`)
Decided by: architect, after rendering the planned overlay

I drew the planned overlay over the demo map at 844x390 before writing revision 2, and looked at it.
A nation-coloured mark at eleven pixels on that nation's own territory is invisible: dark red on
red, teal on teal. The map read as tiles with a few specks on it, which is the failure where the
icon is drawn, the count is right, every test passes, and the owner sees nothing.

So each icon is a dark backing disc first - `#0a0f14` at 0.75 opacity, radius `0.62 * camera.size`
- and then its mark on top at `1.1 * camera.size`, in `playerColor(id, playerIds)`. The disc is the
same for all three kinds, so a kind is read from its mark and never from its background, and the
disc is a `<circle>` of our own, not an asset.

The size went up from `0.8` to `1.1` of the camera size for the same reason: at 844x390 a hex is
13.6 pixels, and a mark that is smaller than two thirds of a hex is a dot rather than a symbol.

The page render before the code submit is where this gets checked again, with the labels on.
