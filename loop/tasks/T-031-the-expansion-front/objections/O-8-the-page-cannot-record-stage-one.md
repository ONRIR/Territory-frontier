# O-8 - No page can produce A6: demo/index.html sends no attack and measures nothing

Status: RESOLVED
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

## Architect response

Accepted. `demo/front.html` is added, built by `demo/build.mjs` (`buildFrontPage`) from the first page's module list plus `src/ui/front-probe.mjs`; `demo/index.html` is byte-identical to before and its test still passes. One file, 309 KB, offline. It starts one nation, sends an `attack` and re-sends it whenever the last order ends, runs `advance` on a timer, and prints on screen: SIMULATION ms (the engine's `advance` only) and DRAWING ms (svg built, set into the page, layout forced; paint is not counted and the page says so) as two separate blocks, each with p95 and worst for the first and the last minute (a run shorter than two minutes is split in halves and each line states its length), plus hexes a second. `?size=3888` builds 72x54, the default stays 432, and `?every=N` sets the tick in ms. A failure is printed on the page, since a phone has no console. Timing is `performance.now`; no average is printed.
One thing you did not list: the first page's module list lacks `core/attrition.mjs`, so a step run inside `demo/index.html` (a press) fails with `attritionFor is not defined`. I found it running the new page in a browser. `demo/index.html` is untouched under A8; the new page's list adds the module, and I am reporting the first page's gap to Main.
Tests: `tests/unit/front-page.test.mjs` (the page is the build, small, offline, no import word; windows and percentiles on hand-computed samples; a fake clock whose step is 3 ms and drawing 7 ms, so the two blocks print 3.00 and 7.00 and cannot be the same figure or their sum; the 3,888 switch; an error shown on the page). Run in headless Chrome on `modal` for both sizes: `evidence/front-page-check-output.md`, labelled as this container, not a phone. Nothing is claimed about his Realme 10.
