# D-005 - No dependency, no TypeScript, and one build step in this task

Status: ACCEPTED - T-002-hex-map-renderer reached DONE at candidate 2903b7f9, gate PASS (pass=77 fail=0, `loop/tasks/T-002-hex-map-renderer/gate/gate-r1-main.log`)
Decided by: architect

The design document's section 12 proposes TypeScript, React, PixiJS, WebGL with a canvas
fallback, Node.js and PostgreSQL. None of that is in this task, deliberately.

The loop's gate is `node --test "tests/**/*.test.mjs"` with no install step and no network at
gate time (`docs/protocol/implementation.md`, runtime row). A dependency would mean either
vendoring it into the repository or adding an install to the gate, and both make the gate
something other than "run the tests". T-001 already established the rule - ES modules, no
dependencies, runs under `node --test` - and this task adds exactly one build step:
`demo/build.mjs`, a plain node script with no dependencies that inlines the same modules into
the page (D-006). The gate still has nothing to install, and the page still needs no server;
the renderer itself can be tested in full without a browser.

What that costs: no TypeScript, so types are checked by tests and by discipline rather than by a
compiler; no PixiJS, so this renderer draws SVG polygons and will not handle tens of thousands
of animated sprites. That is the right trade for a map that has to be *seen* now: the scene is
data (`{ tile, points, fill, stroke, terrain, owner }`), and the client that eventually uses
PixiJS can consume the same scene instead of reimplementing the layout. The choice of PixiJS and
React is not rejected here, only deferred to the task that builds the real client, where a build
step is already unavoidable.
