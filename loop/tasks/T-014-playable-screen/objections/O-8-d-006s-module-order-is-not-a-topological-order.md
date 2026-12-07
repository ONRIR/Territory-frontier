# O-8 - D-006's module order is not a topological order, and cannot be - army and combat import each other

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: D-006 says the twenty-four modules are "the topological order of the import graph ... computed from
the code rather than assembled by hand". Two edges point backwards in the list as written, and one of them is
a cycle: `core/army.mjs` imports `spend` from `core/economy.mjs` and `resolveFight` from `core/combat.mjs`,
both of which the list places after army, and `core/combat.mjs` imports four names from `core/army.mjs`. A
graph with that cycle has no topological order at all, so the property the record claims is not the property
the list has. Nothing breaks today, because neither module reads an import while it loads - combat has no
top-level binding and army's only one is an arrow function that touches no import - so function hoisting
carries the calls. The defect is the justification: a module added later on the strength of "the list is
topological" can be wrong, and the record would say it was right.

Evidence: `src/core/army.mjs:16` is `import { spend } from './economy.mjs'`, `:17` is `import { resolveFight }
from './combat.mjs'`, and `src/core/combat.mjs:12` imports four names from `./army.mjs`. D-006's list puts
`core/combat.mjs` at position 6, `core/army.mjs` at 7 and `core/economy.mjs` at 8. A script over the list that
resolves every import against the positions reports exactly those two violations and no others, and all
twenty-four files exist.

Proposed fix: state the rule the order actually has to satisfy - a module comes after every module whose
top-level value it reads while loading - and say that army and combat import each other, so no topological
order exists and the acyclic part is what can be ordered. Then either keep this order with that reason, or
reorder to `core/economy.mjs, core/army.mjs, core/combat.mjs` and keep the topological claim only where it
holds. A5's byte-equality test is the guard either way.

## Architect response

Accepted, and corrected in the record before this round was submitted. D-006 now says the list is **not** a
topological order and cannot be one: `core/army.mjs` imports `spend` from `core/economy.mjs` and `resolveFight`
from `core/combat.mjs`, and `core/combat.mjs` imports four names back from `core/army.mjs`, so the graph has a
cycle. What the order has to satisfy is narrower, and D-006 states it as that: a module comes after every module
whose **top-level** value it reads while loading, and everything read inside a function body is order-free because
function declarations hoist across the concatenated script. The order is the page's existing one with the engine
inserted before the `ui/` modules.

It is also no longer a claim. The engine's own concatenation failed the first time it ran - three top-level names
collided across modules (`MAX_LEVEL` in army and buildings, `BASE_COST` in buildings and expansion, `RESOURCES` in
economy and snapshot) and the page's script threw `Identifier 'MAX_LEVEL' has already been declared`. The page
test runs the built script and compares what it draws with the test's own call, which is the guard O-8 asks for.
The three renames are in this round: army's `ARMY_MAX_LEVEL`, expansion's private `EXPAND_BASE_COST`, and the
strip's `CHIP_RESOURCES`; the economy's `RESOURCES` keeps its name because your adversarial test imports it.

## Resolution

Resolved by: `loop/tasks/T-014-playable-screen/decisions/D-006-the-page-inlines-the-engine-in-dependency-order.md` (corrected before round 1 was submitted) and `tests/unit/demo-page.test.mjs`.
D-006 now says the list is not a topological order and cannot be one - army, economy and combat form a cycle - and states the rule the order does satisfy: a module comes after every module whose top-level value it reads while loading, with everything read inside a function body order-free. The claim is checkable now: the page test runs the built script and compares what it draws with the test's own call, and the build refuses to inline a module it cannot strip an import from. I re-read D-006 at `e4bd2083bc` and the wording matches the import graph I checked myself.
