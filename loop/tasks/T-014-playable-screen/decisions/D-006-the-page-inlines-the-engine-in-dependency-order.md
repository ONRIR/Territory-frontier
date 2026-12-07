# D-006 - The page inlines the engine, in dependency order

**Date:** 2026-12-07. Answers O-6.

## The problem

A5 requires the committed page to be the build's own output and to draw what the test draws. The page builds
its world from `PAGE_MODULES` (`demo/build.mjs:18-35`), seventeen drawing modules with no engine module among
them. A state needs `createState`, `step`, the command validation, the economy, the buildings, the army and the
combat rules, and none of those is on that list, so as written the page cannot have a state at all.

## The choice

`PAGE_MODULES` grows to the modules the state needs, in dependency order. The list is the topological order of
the import graph, taken from `src/ui/screen.mjs` with `src/core/simulation.mjs` added to it, so it is computed
from the code rather than assembled by hand:

```
core/hex.mjs, core/map.mjs, core/ownership.mjs, core/ledger.mjs, core/supply.mjs, core/combat.mjs,
core/army.mjs, core/economy.mjs, core/buildings.mjs, core/expansion.mjs, core/commands.mjs,
core/simulation.mjs, render/layout.mjs, render/camera.mjs, render/palette.mjs, render/scene.mjs,
render/overlay.mjs, render/svg.mjs, render/overlay-svg.mjs, ui/snapshot.mjs, ui/layout.mjs, ui/format.mjs,
ui/draw.mjs, ui/screen.mjs
```

Twenty-four modules, up from seventeen.

## Why the order matters

The build strips every `import` and concatenates the modules in list order into one inline script. A module that
reads another's top-level value while it loads therefore sees `undefined` if it comes first - `scene.mjs` reads
`BACKGROUND` from `palette.mjs`, and `ui/layout.mjs` reads the card's field ids from `ui/layout.mjs`'s own
constants. A dependency order is not a preference here; it is what makes the concatenation behave like the
modules did. The build already throws on an import it cannot strip, which is the other half of the same guard.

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
