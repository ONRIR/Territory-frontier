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

## 4a. The real tick, and the AI

The governing row, from the measuring task agent: a real tick with the AI's own order set, a fresh prepped state per
rep, every command accepted, three reps, **two nations**. Median, worst in brackets:

| | 432 | 4,000 | 8,000 |
| --- | --- | --- | --- |
| full tick (ms) | 6.17 (6.30) | 28.55 (44.88) | 42.08 (53.27) |

**The end-step-only rows of the previous round are not tick costs and are withdrawn as tick costs.** 1.60 / 9.31 /
16.07 / 17.00 / 67.70 ms measured a settlement, and a tick is not a settlement: in the real tick expansion dominates the
command work, with **80, 94 and 76 accepted expand commands per tick** at the three sizes, each priced at about 1
microsecond per owned cell. The expansion term therefore grows as owned cells times expands per tick, not as map size.

The larger finding is not in the six items this study ranks at all:

| tiles | 432 | 1,024 | 2,025 | 4,096 | 8,100 |
| --- | --- | --- | --- | --- | --- |
| AI decide call (s) | 0.371 | 1.008 | 2.112 | 6.169 | 17.36 |

**The AI's decide call is quadratic in tiles.** Doubling the tile count roughly quadruples the time. **Extrapolated,
not measured:** about a minute at 16,000 tiles and several minutes at 32,000. That extrapolation is also why there are
no 16,000 or 32,000 full ticks in the table above - the run does not get through a tick - so those two rows are absent
rather than slow.

Above 8,000 tiles the AI decides the answer before the drawing or the settlement does.

## 4b. The ranking, rebuilt on the real tick

**Independent of tick pacing, in this order:**

1. **The AI's decide call.** 17.36 s at 8,100 tiles, quadratic, and larger than everything else in the table by two
   orders of magnitude. It is first not because it is the cheapest thing to fix but because above 8,000 tiles nothing
   else can be measured until it moves. It is also the item with the least behind it: this study read `ai.mjs` as a
   *scan* problem (whole-map sorts per call, six times a turn) and the measurement says the cost is worse than a scan,
   so the fix is not designed yet and the next step on this item is a profile of the 17.36 s rather than a proposal.
2. **The expansion term.** About 1 microsecond per owned cell per accepted command, with 76 to 94 accepted commands a
   tick. The frontier set (item 2 of the old list) is what removes the per-command scan, and it now has a number behind
   it. **One conflict, stated:** 94 accepted expands at 4,000, each measured at about 0.365 ms for a nation owning
   roughly a thousand cells, would be 34 ms on its own - more than the 28.55 ms tick. Either the per-command figure does
   not transfer to the tick's state or the owned count inside the tick is much smaller. I cannot settle it from these
   rows and it needs one line from the measuring agent.
3. **The settlement.** The end-tick command still walks the whole map, twice a tick (8,392 cells for a 4,000-cell map),
   so the maintained per-nation tile sets and counts remain a real item - but it is no longer the first one: on the
   end-step-only rows it was the whole of a step, and in a real tick it is one term among several.
4. **The per-cell polygon work in the draw path, and the renderer behind it.** Costed per visible cell at 0.0037 to
   0.0048 ms; the visible-cell count is the input, and it is not yet measured at the zoom the game is played at.
5. **The view model (the old item 3), last among the drawing items.** What it removes - the repeated `entries()` /
   `ownedTiles` / `tilesInOrder` calls - is under 1% of a redraw. It was a reasonable guess about where a redraw's time
   goes, and it was wrong.
6. **Typed arrays, after the per-tile byte count is measured**, and stated for what it is: a precondition for the
   worker, not a speed claim.
7. **The worker last.**

**Dependent on tick pacing, and therefore an input to the T-021 document rather than an ordering here:**

- A real tick at 8,000 tiles already costs 42 ms with two nations and no drawing. If T-021 makes the tick per-frame,
  the budget is 16.7 ms and no drawing fix rescues it. If the tick keeps its own rhythm, the redraw has the frame
  budget to itself.
- **The 95.06 ms sum, and the 10.5 fps derived from it, stay withdrawn permanently.** They added a tick to a frame on
  the assumption of one tick per frame, which nothing in the code does. Cost per tick and cost per redraw are published
  separately.

**Every number above is a floor for two nations.** The settlement and the AI both sweep per nation, so a match with
more nations pays more; the state behind each row - nation count, owned cells, ownership distribution - belongs beside
the number and is not recorded for all of them yet.

## 4c. The AI's decide call, read as a cost problem

A code reading to be checked against the profile, not a fix proposal. `src/core/ai.mjs`, `decide()` at `:134`:

- **Every candidate order is applied through the real engine.** `tryOn` (`:144`) calls `step({ state: scratch,
  commands: [command] })`, and `accepted` (`:150`) does it for each candidate. An `expand` candidate therefore runs
  `canExpand`, which calls `ownedTiles()` and then `expansionCost`, which calls `ownedTiles()` again - and `ownedTiles()`
  (`:178`) is `tilesInOrder(scratch.map).filter(...)`, a **sort of the whole map** plus a filter, twice per candidate.
- **`settlement()` is recomputed per affordability question.** `canPay` calls it (`:163`), and it runs `nationUpkeep`
  and `nationYield` over every owned tile, with a string-keyed map lookup per tile. Every candidate that asks "can I
  pay" pays for two full walks of the nation's tiles.
- **`gapTo` (`:127`) is a scan of every enemy tile with an array allocation and a spread** -
  `Math.min(...tiles.map(distance))` - and it is called once per candidate tile at `:256`, and twice per comparison
  inside the sort at `:293`. That last one is `O(m log m)` calls of an `O(enemies)` function.
- **The whole-map sorts repeat.** `ownedTiles()` is called at `:179`, `:273`, `:292`, `:293` and `:322`; `enemyTiles`
  (`:120`) sorts the whole map once more at `:177`.
- **`cloneState` (`:135`) copies the ownership of every owned tile** once per decide call, which is linear and fine on
  its own, and is the reason a decide call cannot be made cheaper by reusing the live state naively.

The shape this describes is **candidates times per-candidate whole-nation work**, which is quadratic in the nation's
size if the candidate count grows with it - and the measured curve (0.371 s at 432 tiles to 17.36 s at 8,100, roughly
4x per doubling) is what that shape produces.

**But the reading does not add up to the measurement on its own, and it should not be presented as if it did.** At
8,100 tiles a full-map sort is a few milliseconds at most, so a few hundred candidates times a few milliseconds is
under a second, not 17. Something larger is inside the decide call that this reading does not name - the fight and
target loops (`:273`, `:322`, and the `gapTo` inside the sort at `:293`) are the first places to look, because they
combine a per-candidate loop with a scan over all enemies or a re-sort. **The profile has to say which of these terms
dominates**; until it does, the fix is not designed and the study does not propose one.

## 5. Numbers I do not have

- 16,000 and 32,000 full ticks. They are missing because the AI's decide call does not finish a tick there, not because
  they were skipped.
- A profile of the AI's 17.36 s: which part of the decide call is quadratic, so the fix can be designed instead of
  guessed.
- The reconciliation of the expansion arithmetic in 4b, item 2: the per-command figure against the commands a tick
  actually makes.
- The owned cells, nation count and ownership distribution behind every number.
- A worst-case column for expansion, and a corrected empty-step row on the real tick's state.
- The visible-cell count at the zoom the game is actually played at.
- Bytes per tile for our state, measured rather than estimated from field counts.
- The owner's device at the top counts.

The measuring task agent owns all of them, and the order in section 4b does not depend on their values except inside
items 4 to 6.

## 6. What this document does not do

It does not change `src/` or `demo/index.html`, it does not authorise an engine change, it does not move the
ownership unit, and it does not claim the engine is sound. Correctness and determinism of the rules, completeness of
the features, performance under load, and the correctness of the records are four separate questions; this document
answers part of the third one and none of the others.
