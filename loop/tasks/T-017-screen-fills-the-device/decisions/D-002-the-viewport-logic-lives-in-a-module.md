# D-002 - The viewport logic lives in a module, and the page is a call into it

**Chosen:** a new `src/ui/viewport.mjs` exports `viewportOf(window)` and `mountScreen({ window, document, state })`.
`demo/build.mjs`'s page tail becomes a call to `mountScreen`, and `ui/viewport.mjs` joins `PAGE_MODULES`.

**Why:** `demo/index.html` is a string with one inline script, and the test process has no DOM. `tests/unit/demo-page.test.mjs`
compares bytes and greps, so a page that ignored its window would pass it. A1 (the drawing is the viewport's size) and
A5 (a resize redraws, with no setting) can only be proved in the gate if the behaviour is a function a stub window can
drive. The alternative - running the page in a browser inside the gate - adds a browser dependency to the gate for one
task, which D-001 of the project's own decisions refuses.

**What it costs:** the page's behaviour is now split between a module and a two-line tail; a reader has to follow the
call to find the loop. The tail is kept to two lines for exactly that reason.
