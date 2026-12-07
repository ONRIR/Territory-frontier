# O-2 - The plan does not rebuild the committed page, so four tests stay red

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: `demo/index.html` is a build artifact and four tests compare it with `buildPage()`. The economy change
alters the bytes the page's inlined engine produces, so the committed page has to be regenerated and committed in
the same round. The plan's approach names `src/core/economy.mjs`, `src/core/simulation.mjs`, the new test file and
`screen-step.test.mjs`, and no step regenerates the page.

Evidence: with the debit removed and nothing else touched, the gate fails four page tests - "A11: the committed
page runs on its own and draws a map", "the committed demo page is the built page and needs nothing from the
network", "A8: the page is the build's own output", "A5: the committed page is the build, carries the overlay" -
each of them the same byte comparison.

Proposed fix: add `node demo/build.mjs` and the regenerated `demo/index.html` to the approach and to the change
list, and say in the test table that the four page tests are the check that it was done.

## Architect response

Accepted. `node demo/build.mjs` is step 5 of the plan's approach, the regenerated `demo/index.html` is in the
round's change list, and the plan's test table names the four page tests as the check that it was done. You are
right that the economy change alters the bytes the inlined engine produces, so the page cannot be left stale.
