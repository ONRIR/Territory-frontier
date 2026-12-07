# D-005 - The strip's order, and what "at its left edge" means to the pixel

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect

The strip holds, left to right, in one row at 844x390: the title, the turn indicator (the turn
number and two next-turn controls), the six resource chips, then Research, Diplomacy and More. At
390x844 the same elements wrap into two rows, in the same order.

A9 says the title sits "at its left edge, inside the strip". Read loosely that is a range, and a
range is arguable. This plan fixes it: **the title's text box starts at the strip's left edge plus
the strip's padding, exactly** - `strip.x + PAD`, which is 6 at 844x390 - and the test asserts that
number rather than a tolerance. The title's box is wide enough for the string it draws and stops
before the turn indicator's box begins.

The same treatment for the rest of the strip: every element's box comes from the layout function,
the boxes are laid out with a fixed gap, and no two overlap by construction - which the A9, A10
and A11 tests then assert as facts about the numbers rather than as intentions.

Each of the three controls and each of the two next-turn controls carries a hit rectangle inside
the strip's own rectangle, and the hit rectangles are compared with each other and with the chips,
so "none of them overlaps another element of the strip" is a measured statement.
