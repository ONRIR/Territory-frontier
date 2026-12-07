# D-006 - Every mark is our own path data, and every colour is our own palette

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect

There is no artwork in this repository by rule, and the mockup stays out of it. So the chrome's
marks are geometric paths defined in `src/ui/draw.mjs`: a chevron for the next-turn controls, a
ring for population, a coin for money, a bolt for power, a hull for tanks, a sail for ships, a
wing for planes, a shield, a chart, a compass, a gear and a flag-less pennant for the buttons.

Each is a short path built from the box it sits in, so it scales with the panel and cannot drift
from the layout. Colours come from `src/render/palette.mjs` - the terrain and player colours T-002
already defined - plus one panel fill and one ink colour declared in `draw.mjs`.

The nation card is text and glyphs only: a colour swatch, the nation's name and its values, and no
portrait or emblem. The mockup shows a photograph there; this build will not, and `task.md` says
that difference is expected rather than a defect.

What this rules out, explicitly: no `<image>`, no `data:` URI, no `@font-face`, no font file, no
external URL, and nothing traced from the mockup's artwork. A8 asserts the absence, and the
reviewer can check it with one grep.
