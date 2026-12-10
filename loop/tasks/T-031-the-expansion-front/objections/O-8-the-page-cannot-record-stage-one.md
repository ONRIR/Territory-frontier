# O-8 - No page can produce A6: demo/index.html sends no attack and measures nothing

Status: OPEN
Raised by: reviewer
Round: 4
Target: code
Severity: major

Reason: A6 asks for a recording of the front advancing on his Realme 10 and, for the first minute and the last, hexes per second
plus the drawing time and the simulation time as two separate figures, each with its p95 and worst tick. At `a0d7c1777e`
`demo/index.html` carries the `attack` command only inside the bundled engine modules (command validation and `applyCommand`, lines
2303 to 2414); the page itself issues none, so the front cannot be started from it. It has no `performance.now`, no `setInterval`
and no `setTimeout` (counts 0, 0, 0 by grep) and one `requestAnimationFrame`, so no figure A6 names can be read from it. Stage 1 is
ready-and-waiting on his video, and with this page he cannot record one. The architect's build round states A6 has no number
because there is no phone recording; the missing piece is the thing he would record.

Proposed fix: add `demo/front.html`, built by `demo/build.mjs` from the same module list as `index.html` (the page carries
`core/front.mjs`, so the bundle already has what it needs). One nation, one `attack` order on load, `advance` on a timer, and four
readouts printed on screen so they are in the recording: simulation time per tick and drawing time per frame as two separate figures,
each with p95 and worst for the first minute and for the last minute; hexes taken per second; and a switch for 72 x 54 (3,888
hexes) with the default staying 432. Time with `performance.now`, report p95 and worst, never an average. Add a test that the page
builds and that its readouts exist, and note in the evidence that its numbers come from a phone only when he records them there;
numbers taken on this container are labelled with the device. Do not touch `demo/index.html`'s behaviour.
