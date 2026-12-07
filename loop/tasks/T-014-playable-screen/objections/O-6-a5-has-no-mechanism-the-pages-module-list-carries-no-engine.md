# O-6 - A5 has no mechanism: the page's module list carries no engine module

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A5 requires the committed page to be the build's own output and to draw the same bytes the test
draws. The page builds its world from `PAGE_MODULES`, which carries the drawing modules only. A state needs
`createState`, `step`, the command validation, the economy, the buildings, the army and the combat rules, and
none of those is on that list, so either the list grows or the page cannot have a state at all. The plan's
"what exists now" treats `demo/build.mjs` as unchanged and its test plan says only that `demo-page.test.mjs`
is extended.

Evidence: `demo/build.mjs:18-35` - seventeen modules, with no `core/simulation.mjs`, `core/commands.mjs`,
`core/economy.mjs`, `core/buildings.mjs`, `core/army.mjs` or `core/combat.mjs`. `tests/unit/demo-page.test.mjs:35`
asserts the page contains `demoScreen(demoWorld(DEMO))`, which the new signature replaces.

Proposed fix: name the modules the page will inline and the order they go in - the build strips imports and
concatenates, so a module that reads another's top-level value at load time constrains that order - and say
what `demo-page.test.mjs:35` asserts once the signature changes. Keep the test that the page carries no
import and one script.
