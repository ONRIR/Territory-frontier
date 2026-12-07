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
  maintain and to test. The same cuts the other way, and section 4b carries the number: at 16,000 a step is 25.26 ms
  and `buildScene` 69.80 ms, so a faster engine does not rescue the drawing either, and neither half is the priority
  on its own.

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

## 4a. What the measured stages say, and what they change here

The measuring task agent's numbers, on the real engine at main `9934ccc` with no engine change, relayed by Main. They
are his, not mine, and they are quoted as given. Medians, worst in brackets.

| stage | 432 | 4,000 | 8,000 | 16,000 | 32,000 |
| --- | --- | --- | --- | --- | --- |
| full step (ms) | 0.54 | 3.01 | 6.21 | 25.26 (32.02) | 33.31 (63.91) |
| end-tick command, each, twice a tick (ms) | 0.143 | 2.79 | - | ~12.6 | ~16.7 |
| expansion command (ms) | 0.001 | - | - | - | 0.001 |
| movement command (ms) | 0.006 | - | - | - | 0.006 |
| empty step (ms) | 0.001-0.003 at every size | | | | |
| change matrix: no change / one cell / ten cells / several fronts (ms) | 0.000-0.014 at every size | | | | |
| `counts()` alone (ms) | 0.016 | 0.099 | 0.248 | 0.408 | 0.658 |
| `buildScene` (ms) | 2.04 | 11.79 | 18.90 | 69.80 | 57.86 |

**What they confirm.** Item 1 is the step. At 16,000 the two end-tick commands are 2 x ~12.6 = 25.2 ms against a 25.26
ms step, and at 32,000 2 x ~16.7 = 33.4 against 33.31: the settlement, which walks the nation's tiles through the same
full scan this study named, is effectively the whole of a step, and nothing else in the step is measurable. `counts()`
climbing 0.016 to 0.658 ms is the same structure in a smaller place. Item 3 is the largest single number at the top
count: `buildScene` 57.86 ms against a 33.31 ms step.

**What they change.** Item 2, the frontier set, drops. The expansion command is 0.001 ms flat at 432 and at 32,000: the
double scan and the `Math.min` spread are real in the code and are not where the time goes. It stays on the list as a
safety and memory item - a spread that stops being safe at large counts is a defect waiting for a bigger map - not as a
performance win. Items 1 and 3 move ahead of everything else, item 1 first because it is the smaller change carrying
the larger confirmed share of a step.

**What they contradict, stated rather than smoothed.**

- The study said the repeated recomputation in the rules - expansion, the AI's sorts - is where a step goes. The
  numbers say the rules' command handlers are flat and the cost is in the settlement, a different rule, and in
  preparing the scene, which is not a rule at all. The code reading was right about what the code does and wrong as a
  claim about cost.
- The change matrix flat at 0.000-0.014 ms says per-event work is already negligible, so "incremental" in the sense
  this study used it - a dirty set per event - buys nothing. What is expensive is anything that walks all of the
  ownership, once per settlement or once per frame. The word survives, the mechanism it named does not.
- The end-tick figures and the step do not reconcile at 4,000: 2 x 2.79 = 5.58 against a 3.01 ms step. Either the two
  rows were measured on different states or the end-tick figure is not the per-command median at that size. I cannot
  tell which from the numbers and I am not going to average the difference away; it needs one line from the measuring
  agent.
- `buildScene` is not monotonic: 69.80 ms at 16,000 and 57.86 ms at 32,000. Viewport culling would explain it, but
  "would explain" is not a measurement, so no ordering here rests on the 32,000 figure being lower than the 16,000 one.

**The one number that now decides the next step.** `buildScene` is the largest item at the top count, and these figures
do not say how much of it is deriving the draw list - the `entries()` sort and the per-nation `ownedTiles`, which items
1 and 3 remove - and how much is building a polygon per visible tile, which only a different renderer removes. That
split decides whether item 3 or the renderer comes next, and it is the single number I would ask for.

**The revised order.** 1, then the `buildScene` split, then either 3 or the renderer on that split, then typed arrays,
then the worker. The worker stays last and the numbers strengthen the reason: it would move 33 ms of settlement off the
main thread without removing any of it, and item 1 removes it. **This order is itself superseded by section 4b**, which
is the one that stands.

## 4b. The Reviewer's attack, accepted

The Reviewer took the ordering apart with these numbers and with the code, and Main accepted the result. This is the
ordering that stands, with each correction stated rather than folded in quietly.

- **Item 1 is confirmed, and stronger than section 4a put it.** The settlement - the `default` branch of
  `applyCommand` into `stepEconomy`, `nationYield`, `tilesOf`, `ownedTiles` - is 93% of a step at 4,000 and half of it
  at 16,000 and 32,000. It starts.
- **Item 2 is deferred, and the figure that dropped it is withdrawn.** 0.001 ms for an expansion command cannot be
  right while `expansionCost` takes a `Math.min` over every owned tile: that row is empty of meaning rather than
  evidence that expansion is cheap. A successful expansion has to be measured at 16,000 and at 32,000 before the
  frontier set is judged at all; until then it sits behind whatever wins.
- **`counts()` leaves the reasoning.** It is a dead function in `src/` - nothing calls it - so its 0.016 to 0.658 ms is
  not on a hot path. What it was carrying, that a full scan grows with the map, is carried by the settlement, which
  does the same scan and is measured on the path the game takes.
- **Typed arrays are a precondition, not a speed claim.** Item 5's real justification is that packed tiles are what
  make a worker boundary cheap. As a speed item on its own it has no measurement behind it, and it is not sold as one
  here.
- **The two halves are one problem, and the number is the sum.** At 16,000 a step is 25.26 ms and `buildScene` is
  69.80 ms: **95 ms before the browser parses, lays out or paints anything**. A faster engine does not rescue the
  drawing and a faster drawing does not rescue the engine. Section 1 said only the first half; this is both.
- **The order that stands.** Item 1. Then one measurement run that both splits the redraw and re-measures expansion
  properly. Then item 3 or item 4 on the basis of that split. Item 2 behind whichever of those wins. Item 5 after the
  per-tile byte count is measured. The worker last.
- **The figures above are quoted from a message, not from the tree.** Main's condition on acting on this order, and it
  is right: the measuring task agent commits the script and its output the way the border-corner table is committed,
  and this section cites that file. Until then the ordering is provisional, and it is the only ordering in this
  document - sections 4 and 4a no longer carry one.

## 5. Numbers I do not have

Stated so nobody reads a guess as a measurement:

- The split of `buildScene` between deriving the draw list and building a polygon per visible tile, and the split of a
  full redraw between that and serialising the string plus the browser's parse, layout and paint. Section 4a says why
  the first of these now decides the order. **Partly supplied:** the step's own split is measured (section 4a) - the
  settlement is the step.
- The split of a step between command validation, the rules a command calls, the AI, and settlement.
- Allocation volume and GC pauses per frame and per step, at 432, 4,000 and 16,000 land units.
- Bytes per tile for our state as it stands, measured rather than estimated from field counts.
- The owner's device at 16,000 land units, for any of the above.

The measuring agent owns all five. This document's ordering does not depend on their values; the choice between the
last three items does.

## 6. What this document does not do

It does not change `src/` or `demo/index.html`, it does not authorise an engine change, it does not move the
ownership unit, and it does not claim the engine is sound. Correctness and determinism of the rules, completeness of
the features, performance under load, and the correctness of the records are four separate questions; this document
answers part of the third one and none of the others.
