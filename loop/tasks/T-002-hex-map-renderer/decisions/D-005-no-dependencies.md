# D-005 - No dependency, no build step, no TypeScript in this task

Status: PROPOSED
Decided by: architect

The design document's section 12 proposes TypeScript, React, PixiJS, WebGL with a canvas
fallback, Node.js and PostgreSQL. None of that is in this task, deliberately.

The loop's gate is `node --test "tests/**/*.test.mjs"` with no install step and no network at
gate time (`docs/protocol/implementation.md`, runtime row). A dependency would mean either
vendoring it into the repository or adding an install to the gate, and both make the gate
something other than "run the tests". T-001 already established the rule - ES modules, no
dependencies, no build step, runs under `node --test` and in a browser - and a renderer that
follows it can be tested in full without a browser.

What that costs: no TypeScript, so types are checked by tests and by discipline rather than by a
compiler; no PixiJS, so this renderer draws SVG polygons and will not handle tens of thousands
of animated sprites. That is the right trade for a map that has to be *seen* now: the scene is
data (`{ tile, points, fill, stroke, terrain, owner }`), and the client that eventually uses
PixiJS can consume the same scene instead of reimplementing the layout. The choice of PixiJS and
React is not rejected here, only deferred to the task that builds the real client, where a build
step is already unavoidable.
