# Where the cost goes: why reference games run huge maps, and what our engine does instead

Written by the Architect at Main's request on 2026-12-07 22:01 EET, from the owner's question: why do reference games
run huge maps and huge ownership changes at good performance, and what is the architectural difference between them
and us. He asked for no assumption that raising the cell count is the answer, and no assumption that the engine is
incapable at large numbers before the bottleneck is named. **This document carries no measurement of mine.** The
measuring task agent runs the stages on the real engine and owns every number about our performance; where a number
would decide something, this document says it is missing and what it would decide. Nothing here changes `src/` or
`demo/index.html`, and nothing here is approved for implementation.

## 1. OpenFront, from its published code

Repository `github.com/openfrontio/OpenFrontIO`, cloned at commit `6016b4e680607d9fedca1bd087ec3b3bf6077eaf`
(2026-12-07). The tree is a monorepo: `packages/engine` (126 TypeScript files, the rules), `packages/engine-api`
(the types and the worker message protocol), `packages/engine-lib` (shared helpers, including the tile set),
`src/server` (65 files, authoritative game hosting) and `src/client` (628 files, everything the browser draws).

The files this section rests on:

- `packages/engine/src/game/GameImpl.ts:648` - `executeNextTick(): GameUpdates`. One tick runs the registered
  executions (`this.execs.forEach((e) => e.tick(this._ticks))`), then asks every player for a **delta**
  (`player.toUpdate(...)`) and returns the updates, not the world.
- `packages/engine/src/game/PlayerImpl.ts:165` - `_borderTiles = new TileSet()`. A player's border is a maintained
  set, not something recomputed by scanning cells. `sharesBorderWith` (`:579`) reads that set.
- `packages/engine-lib/src/game/TileSet.ts` - a compact set of tile references: a `Uint32Array` of values in insertion
  order plus an open-addressing hash table in a typed array. Its own docstring gives the reason: "Compared to
  Set<TileRef> at V8's ~30+ bytes per element this costs ~12 bytes, which matters because every owned tile of every
  player sits in one of these for the whole game - tens of MB on large maps."
- `packages/engine/src/worker/Worker.worker.ts` - the engine runs inside a Web Worker behind a message protocol
  (`MainThreadMessage` / `WorkerMessage`), with `MAX_TICKS_BEFORE_YIELD = 4` so a catch-up cannot monopolise the
  worker or flood the page.
- `src/server/GameServer.ts:1458` - the authoritative turn loop is a `setInterval` on the server, not a frame loop in
  the page.
- `src/client/render/gl/Renderer.ts` - the client renderer, WebGL2, with a fixed pass order. Its own header lists the
  data sync as "tile flush -> heat update -> border compute", then a base pass for terrain and territory fill, then
  borders, units, structures and effects. `BorderComputePass` and `BorderStampPass` (`Renderer.ts:124-125`) compute
  the border image on the GPU from a tile texture; the CPU uploads changed tiles and draws a handful of passes.

**What transfers to us, and what does not.**

- *Transfers:* the separation of the simulation from the drawing, the delta channel (`executeNextTick` returns what
  changed), a maintained border set per nation instead of a per-frame scan, and packed tile storage over objects.
  These are all choices available to a single-page game with no server.
- *Transfers with care:* the Web Worker. Our engine is already pure functions over plain state with no DOM access, so
  it can move behind a worker boundary. What it costs is a message protocol, a serialisation of the state (or a move
  to shared typed arrays), and tests that drive the engine across that boundary instead of calling it.
- *Does not transfer as-is:* the server-authoritative model (it exists to run thousands of concurrent matches and to
  make cheating hard; a single-player page gains nothing from it), and WebGL2 as a reflex. The owner's device is a
  Realme 10, and the measured facts we already have are that canvas at 4,000 land units is 14.56 ms a frame (46.9
  fps) and SVG at 4,000 is 10.7 fps in the density experiment. A GPU pipeline is the right end state for large counts
  and the wrong first step: it does not fix a per-frame sort, and it costs the owner a second rendering path to
  maintain and to test. The same cuts the other way: a faster engine does not rescue the drawing either. The two
  costs are published separately in section 4a, and there is no combined figure, because nothing in the code ticks
  once per frame.

## 2. Territorial.io, from behaviour only

No claim in this section is about its code. I did not read it and there is nothing published to read. The behaviour a
player can observe: a browser match with hundreds of nations on one map, the whole map visible and zoomable while it
runs, borders drawn as smooth curves rather than cell edges, and the picture stays responsive while many nations
expand at once.

Any mechanism below is an **inference from that behaviour**, not a finding: that the simulation runs on a cadence
independent of the display, that the per-frame work is proportional to the pixels drawn rather than to a count of
per-cell objects or elements, and that the border is produced by the renderer from an ownership image rather than
from a per-nation list of edges. The one thing the behaviour establishes on its own is the ceiling: it is possible to
draw a large map with smooth borders and stay responsive in a browser tab, so our difficulty is in our choices, not in
the platform.

## 3. Our engine, file by file

The six questions Main asked, answered from the code.

**Does a step check every cell, or only the affected ones?** The step itself is already local: `src/core/simulation.mjs`
`step()` iterates the command list it is given and applies each through the module that owns the rule. It never walks
the map. But the rules a command calls do walk it, and they walk more than the command needs:

- `src/core/ownership.mjs` `ownedTiles(playerId)` is `[...owners.entries()].filter(...)` - a full copy and filter of
  every owned tile on the map, every call, for one nation's tiles. `countFor` and `counts` are full scans on every
  read, deliberately (the file says counts are recomputed rather than cached "so they cannot drift").
- `src/core/expansion.mjs:18` and `:40` both call `ownedTiles`, and `expansionCost` then computes the nearest owned
  tile with `Math.min(...owned.map((o) => distance(o, t)))` - a scan of every owned tile to price one candidate, and
  a spread into `Math.min` that stops being safe at large counts. A single `expand()` therefore does two full scans
  and two array allocations, and `expand()` calls `canExpand()`, which calls both.
- `src/core/economy.mjs` `nationYield` iterates the nation's tiles (through `tilesOf`, which is `ownedTiles` plus a
  `tileAt` string-keyed map lookup per tile) on every settlement.
- `src/core/ai.mjs:178` defines its own `ownedTiles()` as `tilesInOrder(scratch.map).filter(...)` - a **sort of the
  whole map** - and calls it at `:179`, `:268`, `:273`, `:292` and `:322`, with another full sorted walk at `:245`.
  `tilesInOrder` (`src/core/map.mjs:142`) sorts on every call.
- `src/core/simulation.mjs:138` `mapController` sorts every tile on the map to read the win condition.

**Is the neighbour and border work recomputed repeatedly?** Yes, on both sides. Nothing maintains a border set: the
draw path derives the border from ownership on every frame. `src/render/scene.mjs:29` (`ownersOf`) and
`src/render/overlay.mjs:82` call `ownership.entries()`, which sorts every owned tile by coordinate; `overlay.mjs:91`
calls `ownedTiles(playerId)` per nation per frame; `src/ui/screen.mjs:113`, `:220` and `:240` call `entries()` again,
and `:52`, `:91` and `:229` call `tilesInOrder`. A single full redraw therefore sorts the owned tiles several times
and scans them once per nation, before any string is built. OpenFront's `_borderTiles` is the shape of the fix: the
border is a set that capture updates, and reading it is iteration, not a scan.

**Do per-cell objects cost much against typed arrays?** We store a tile as an object with five fields in a `Map`
keyed by the string `"q,r"` (`src/core/hex.mjs` `key`), and ownership as a `Map<string, playerId>`. Per tile that is
the object, the string key, and two map entries: on the order of a hundred bytes and a string allocation for every
lookup, against 8 to 16 bytes for a packed record in a typed array. At the demo's few hundred tiles it does not
matter; at 16,000 it is a few megabytes and thousands of string allocations per frame, and at the counts the owner is
asking about it is the difference OpenFront's `TileSet` docstring quantifies from its own experience (~12 bytes
against ~30+ for a `Set`). **How much of our frame time is string keys and map lookups is exactly the kind of number
I do not have**; the measuring agent's stage breakdown will say.

**Do expansion and occupation recompute more than necessary?** Expansion does (two full scans per attempt, above).
Occupation in the sense of capture is a single map write; the cost is not the write but the border and count
derivations that follow it, and today those are redone from scratch by whoever asks next.

**Can the simulation be separated from the rendering, and the engine run in a Worker, and why?** Yes, and it is
already half done: nothing in `src/core` touches the DOM, and `src/ui/screen.mjs` is the one place that turns state
into a drawing. The blockers are that the state is a graph of `Map`s and objects (so a worker boundary means either
structured-cloning it per message or moving to typed arrays first), that the draw path reads ownership structures
directly rather than a view model, and that the page's tests drive `mountScreen` through a stub DOM. A worker is
worth doing when the **step** is what costs, and today the evidence points at the **draw path**: the frame loop is
already incremental (`src/ui/viewport.mjs` rewrites only the band element), while the ownership picture is rebuilt in
full on every redraw, string-sorted several times before serialisation. Doing the worker first would move a cost that
is not yet the biggest one and add a protocol to debug.

**Which operations can become incremental or local?** The counts per nation (maintained on claim and transfer), the
per-nation tile set (maintained, iterable), the border or frontier set per nation (maintained on capture, which also
gives the AI its candidate list and gives expansion its nearest-tile distance without a scan), the settlement totals
(updated by the delta of tiles that changed since the last settlement), the draw list (dirty tiles instead of the
visible set rebuilt), and the front band (already incremental).

## 4. Ordered by expected return and risk, and where to start

1. **Maintained per-nation tile sets and counts** (replaces `ownedTiles`, `countFor`, `counts`, `entries`).
   Return: removes the sort and the per-nation scan from every frame and every expansion. Risk: a cache that drifts;
   mitigated by keeping the maintenance inside `claim`/`transfer` and adding a property test that recomputes from the
   tiles and compares. **Start here.**
2. **A frontier set per nation** (tiles of the nation adjacent to a tile it does not own). Return: expansion's
   nearest-tile distance and the AI's target list stop being full scans; `Math.min(...array)` disappears. Risk: same
   drift risk, same mitigation, and the frontier must be recomputed on every capture that changes the boundary -
   which is local work.
3. **A view model for the draw path**: one derivation from ownership to what the scene and overlay need, built once
   per change rather than per frame, with a dirty set. Return: the largest single win in the redraw, because it
   removes the repeated `entries()`/`ownedTiles`/`tilesInOrder` calls that precede the string build. Risk: medium -
   it touches the render modules' inputs, and every render test has to go through it.
4. **Measure, then choose the renderer.** The measurement decides between SVG with a dirty-tile path, canvas, and
   WebGL2. Return: potentially the largest win, and the only one that makes 16,000 land units plausible on the
   owner's device. Risk: high - a second rendering path to maintain, and the current SVG renderer is the one every
   visual criterion is written against.
5. **Packed tiles and typed arrays.** Return: memory and cache locality, and the precondition for cheap worker
   transfer. Risk: high - every module that touches a tile changes, and the rules are the part of this project with
   the most tests pinned to their current shape.
6. **The engine in a Worker.** Return: keeps the page responsive while a step runs, and lets the step grow with the
   map. Risk: medium to high - a protocol, a serialisation or shared arrays, and headless tests across the boundary.
   Worth doing after 1 to 3 and after the measurement says the step is the cost.

None of these changes the ownership unit, and none of them is the smoothing question: they make the same ownership
cheaper to read. **There is no sequence in this section any more.** The measured numbers arrived after it was written,
the Reviewer then took the sequence apart with those numbers and with the code, and the ordering that stands is in
section 4b. What is above is the reasoning behind the items, not their order.

## 4a. The measurement round, corrected

The first round of stage numbers was withdrawn by the measuring task agent: the state was reused across sizes and the
budget was spent, so commands were being refused. Every row below replaces a withdrawn one, and every conclusion built
on a withdrawn row is withdrawn with it - including the 95.06 ms sum and the 10.5 fps that came from it (section 4b).

End-tick command, twice per tick, a fresh state each time. Median, worst in brackets:

| | 432 | 4,000 | 8,000 | 16,000 | 32,000 |
| --- | --- | --- | --- | --- | --- |
| end-tick command (ms) | 1.60 (7.09) | 9.31 (13.36) | 16.07 (21.29) | 17.00 (58.06) | 67.70 (69.30) |

Cells read by that command: **904 at a 432-cell map, 8,392 at a 4,000-cell map.** It walks the whole map, twice a tick.

One successful expansion command, against the cells the nation owns: 0.133 ms at 113 owned, 0.365 at 1,049, 0.746 at
2,092, 2.975 at 4,193, 8.754 at 8,349. Linear in owned cells, about **1 microsecond per owned cell**.

`buildScene`: 4.09 / 7.82 / 9.52 / 16.29 / 48.39 ms, with **150 / 1,107 / 2,563 / 4,293 / 10,044 visible cells** and
0.0037 to 0.0048 ms per visible cell. The sort is **under 1%** of it.

**What this changes in the study.**

- **Item 1 stands, and the mechanism is now counted rather than argued.** The settlement walks the map - 8,392 cells
  for a 4,000-cell map - twice a tick, and it is the end-tick command that the numbers now measure directly.
- **Item 2 comes back, with a number.** A successful expansion is linear in owned cells at about 1 microsecond each,
  8.754 ms at 8,349 owned. The 0.001 ms row was refused commands, exactly as the Reviewer argued, so the frontier set
  has a measured cost to remove rather than no cost at all.
- **Item 3's justification is measured out.** The repeated `entries()` / `ownedTiles` / `tilesInOrder` calls it was
  going to remove are under 1% of the redraw. Item 4 moves ahead of it on the drawing side, and item 3 drops to last
  among the drawing items. The view model was a reasonable guess about where a redraw's time goes; it was wrong.
- **The 16,000 row is anomalous and nothing may be derived from it.** It costs half its neighbours' per-cell rate and
  its mean is 17.00 against a worst of 58.06. The 69.80 ms `buildScene` figure and the 2.76 ratio that went with it
  were both read off that row: **both are withdrawn** until the row is re-run or explained.
- **Redraw cost is a function of visible cells, not of map size.** That is a condition on every redraw number here, not
  an absolute verdict, and the visible-cell count at the zoom the game is actually played at is not yet measured.
- **There is no game loop in the code.** `demo/index.html` calls `step()` once: no `requestAnimationFrame`, no
  interval. The design says a step is 30 seconds, and T-021 is what makes it real time, so whether a tick ever has to
  fit a frame budget is an open design decision and not a measured fact.

## 4b. The ranking, split by what it depends on

The Reviewer's ruling, accepted by Main. The ranking is stated in two parts, because one part is not knowable yet.

**Independent of tick pacing, and in this order:**

1. **The settlement: maintained per-nation tile sets and counts (item 1).** The end-tick command walks the whole map,
   twice a tick, and the map walk is what the numbers measure.
2. **The frontier set for expansion (item 2).** About 1 microsecond per owned cell, 8.754 ms for one successful
   expansion at 8,349 owned cells.
3. **The per-cell polygon work in the draw path, and the renderer behind it (item 4).** Costed per visible cell at
   0.0037 to 0.0048 ms, and the visible-cell count is the input.
4. **Item 3, the view model, last among the drawing items.** What it removes is under 1% of a redraw.
5. **Typed arrays (item 5), after the per-tile byte count is measured** - and stated for what it is: a precondition
   for the worker, not a speed claim.
6. **The worker last.**

**Dependent on tick pacing, and therefore an input to the T-021 document rather than an ordering here:**

- If the tick keeps its own rhythm, the binding constraint is the tick's own period and the redraw has the frame
  budget to itself.
- If T-021 makes the tick per-frame, the budget is 16.7 ms and the settlement and the redraw compete for it.
- **The 95.06 ms sum, and the 10.5 fps derived from it, are withdrawn permanently.** They added a tick to a frame on
  the assumption of one tick per frame, which nothing in the code does. Cost per tick and cost per redraw are
  published separately, and a sum exists only if T-021 makes the tick per-frame.

**Every step number above is a floor for one nation.** The settlement sweeps per nation, so each figure is one
nation's settlement, twice a tick. The nation count, the owned cells and the ownership distribution belong beside each
number; they are not yet recorded for all of them.

## 5. Numbers I do not have

Named so nobody reads a guess as a measurement. These supersede the five this section carried before the corrected
round.

- The corrected full-step and empty-step rows, which the withdrawn round did not produce.
- A worst-case column for expansion, not only a median.
- Expansion commands per tick: how many successful expansions a real tick actually makes.
- The nation count, owned cells and ownership distribution beside every number, since the settlement sweeps per nation.
- The visible-cell count at the zoom the game is actually played at, which is what a redraw costs against.
- The split of a redraw between the per-cell polygon work, the string build, and the browser's parse, layout and paint.
- Bytes per tile for our state, measured rather than estimated from field counts.
- The owner's device at the top counts, for either cost.

The measuring task agent owns all of them. This document's ordering in section 4b does not depend on their values; the
choice inside item 3 to 5 does, which is why they are ordered as they are.


## 6. What this document does not do

It does not change `src/` or `demo/index.html`, it does not authorise an engine change, it does not move the
ownership unit, and it does not claim the engine is sound. Correctness and determinism of the rules, completeness of
the features, performance under load, and the correctness of the records are four separate questions; this document
answers part of the third one and none of the others.
