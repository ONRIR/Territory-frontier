# D-006 - The page inlines the engine, in dependency order

**Date:** 2026-12-07. Answers O-6.

## The problem

A5 requires the committed page to be the build's own output and to draw what the test draws. The page builds
its world from `PAGE_MODULES` (`demo/build.mjs:18-35`), seventeen drawing modules with no engine module among
them. A state needs `createState`, `step`, the command validation, the economy, the buildings, the army and the
combat rules, and none of those is on that list, so as written the page cannot have a state at all.

## The choice

`PAGE_MODULES` grows to the modules the state needs. **The list is not a topological order, because no such order
exists**: the import graph has two cycles - `core/army.mjs` imports `core/economy.mjs`, which imports
`core/army.mjs`, and `core/army.mjs` imports `core/combat.mjs`, which imports `core/army.mjs`. Revision 3 called it
a topological order, which was wrong (O-8, the reviewer's minor).

What the order actually is: **every module the page needs, with each module's top-level constants initialized
after the modules whose top-level constants it reads, and no other constraint** - because everything a module
reads from another module inside a function body is order-independent in a single concatenated script, where
function declarations hoist. The order is the one the page already used, extended by placing the engine's modules
before the `ui/` ones:

```
core/hex.mjs, core/map.mjs, core/ownership.mjs, core/ledger.mjs, core/supply.mjs, core/combat.mjs,
core/army.mjs, core/economy.mjs, core/buildings.mjs, core/expansion.mjs, core/commands.mjs,
core/simulation.mjs, render/layout.mjs, render/camera.mjs, render/palette.mjs, render/scene.mjs,
render/overlay.mjs, render/svg.mjs, render/overlay-svg.mjs, ui/snapshot.mjs, ui/layout.mjs, ui/format.mjs,
ui/draw.mjs, ui/screen.mjs
```

Twenty-four modules, up from seventeen.

## Why the order matters, given that no topological order exists

The build strips every `import` and concatenates the modules in list order into one inline script. The failure the
order prevents is narrow and real: a module whose **top-level** initializer reads a binding another module defines
with `const` or `let` sees a temporal-dead-zone error if it comes first. Everything else - and it is everything in
the engine - is a function that reads its imports when it is called, and function declarations hoist across the
whole concatenated script.

So the claim this decision makes is testable rather than argued: **the built page's script, run as one script,
draws the same bytes the test draws.** `tests/unit/demo-page.test.mjs` extracts the page's script, runs it with a
stub `document` that records what it sets, and compares the result with `demoScreen` called directly from the
test. If the order were wrong, that comparison is where it fails - and it fails on the page, which is the thing
the owner opens. The build also throws on an import it cannot strip, which is the other half of the same guard.

## What the page calls, and what the test asserts

The page calls `demoScreen({ state: demoState(DEMO) })`: `demoState` builds the demo's state with the same map,
the same two nations, the same budget and the same forty tiles each that `demoWorld` builds today, so the page
still draws the picture the owner opens, from a real state.

`tests/unit/demo-page.test.mjs:35` asserted the page contains `demoScreen(demoWorld(DEMO))`. After this change it
asserts the page contains `demoScreen({ state: demoState(DEMO) })` and `function demoState(`, and it keeps the
assertions that already hold: one inline module script, no `src=`, no `href=`, no `fetch(`, and every module
`PAGE_MODULES` names inlined with its marker.

## The cost, stated

The page's script is larger - twenty-four modules instead of seventeen - and it now carries the model, so a
change to the engine changes the page's bytes. That is the point of A5: the page is the build's output, and the
build is the repository's code.
