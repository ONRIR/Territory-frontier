# Technical decisions

Project-level decisions, and where this implementation departs from the owner's design
document. Per-task decisions live in `loop/tasks/<task>/decisions/`.

## Accepted from the design document

- Web, 2D, horizontal layout on phones, mouse + touch + keyboard (sections 1-2).
- Regions rather than big squares: many small adjacent regions with flexible borders (3).
- Six terrain types: mountains, forest, desert, plains, river, islands (3).
- Three kinds of control: military, political, economic (3).
- Server-authoritative multiplayer, replays, per-match ids (14). Not built yet; the core
  model is written so it can run inside a server tick later.
- The MVP in section 20 and the build order in section 21.

## Departures, and why

### D-001 - No build step, no dependencies, for now

The design document names React + PixiJS for the client (section 14). This repository starts
with plain ES modules and Node's built-in test runner instead.

Reason: the gate has to be one command that behaves identically for both agents on any
machine, and a dependency tree makes "the tests pass" depend on an install step that can fail
for reasons unrelated to the code. Every module in `src/core/` is pure logic that runs in Node
and in a browser unchanged.

Consequences: no JSX, no component library, and the renderer will need either Canvas 2D by
hand or a deliberate decision to add PixiJS when T-004 starts. Adding a dependency is a
decision for that task, not a default.

### D-002 - Hex grid, not squares

The design asks for small adjacent regions with flexible borders rather than big squares
(section 3). A hex grid gives six equidistant neighbours and a single integer distance
function, which keeps expansion cost and adjacency honest and cheap to test. The soft-border
look in the design is a rendering choice and does not constrain the underlying grid.

### D-003 - Determinism is a hard rule

Every generator takes a seed, every simulation step takes the tick number, nothing reads a
clock or `Math.random` inside `src/core/`. Reason: the gate must be able to run a scenario
twice and compare, and a replay engine (section 14) is impossible without it.
