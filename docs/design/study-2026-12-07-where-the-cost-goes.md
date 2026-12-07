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

**Is the neighbour and border work recomputed repeatedly?** Yes, on both sides. What follows is a code reading, an
attribution of cost rather than a measurement of it; section 4b's first item is the breakdown that turns it into one. Nothing maintains a border set: the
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
worth doing when the **step** is what costs, and the evidence now says the step is where the cost is - but it is the
AI's decide call inside the step, not the engine's rules (section 4c). The draw path is the smaller of the two: the frame loop is
already incremental (`src/ui/viewport.mjs` rewrites only the band element), while the ownership picture is rebuilt in
full on every redraw, string-sorted several times before serialisation. Doing the worker first would move a cost that
is not yet the biggest one and add a protocol to debug.

**Which operations can become incremental or local?** The counts per nation (maintained on claim and transfer), the
per-nation tile set (maintained, iterable), the border or frontier set per nation (maintained on capture, which also
gives the AI its candidate list and gives expansion its nearest-tile distance without a scan), the settlement totals
(updated by the delta of tiles that changed since the last settlement), the draw list (dirty tiles instead of the
visible set rebuilt), and the front band (already incremental).

## 4. Where to start

The ranking is **section 4b**, rebuilt on the measured row and reordered by the Reviewer. An earlier version of this
section carried its own list, written before any number existed, and it opened with maintained per-nation sets and
said "start here". That list is withdrawn rather than kept beside the measured one: two rankings in one document invite
the reader to follow the wrong one. What survives from it is the reasoning about the worker above, and two structural
answers the measurement did not change - the maintained sets are shared groundwork (4b item 2), and the renderer choice
stays a measurement subject to the zoom decision (4b item 4).

## 4a. Three parts, measured separately

**Every number in this section and in section 4c comes from `scripts/bench/results.md`**, produced by the scripts in
`scripts/bench/` - `decide1.mjs` for the decide call, `tick.mjs` for the apply row, `expand1.mjs` for one expand
command, `scene3.mjs` for the draw, `counters2.mjs` and `nations.mjs` for the read counts. Measured 2026-12-07 on Node
v22.23.5, 1 vCPU, at `main @9934ccc`. State shape on every row: **2 nations**, seed 7, budget 150, 28% of the land per
nation with a shared border, no AI in the prep, and a fresh state per rep.

The row that governs this study is not a tick. It measures **applying a prepared order set**: the AI has already
decided, and the engine runs the commands. At 4,000 tiles the decide call alone is 6.169 s against that row's 28.55 ms,
so the two are three orders of magnitude apart and belong in different columns.

| cells | decide (s, one call) | apply (ms, median / worst) | draw (ms, `buildScene`) | owned per nation |
| --- | --- | --- | --- | --- |
| 432 | 0.371 | 6.17 / 6.30 | 4.09 | 113 |
| 1,024 | 1.008 | - | - | - |
| 2,025 | 2.112 | - | - | - |
| 4,000 | - | 28.55 / 44.88 | 7.82 | 1,049 |
| 4,096 | 6.169 | - | - | - |
| 8,000 | - | 42.08 / 53.27 | 9.52 | 2,092 |
| 8,100 | 17.36 | - | - | - |

**The decide call is the largest number in this document by three orders of magnitude.** Its measured exponent is
**1.31** from 432 to 8,100 tiles, rising to **1.52** at the top of that range - not quadratic, and the label matters:
extrapolating on the measured exponent gives about **42 s at 16,000** and **105 s at 32,000**, where a quadratic fit
would give 68 s and 271 s. Both are extrapolations; the cheaper curve still ends in minutes.

**That is the answer to the owner's question about 16,000 and 32,000.** Those rows are not missing because drawing is
expensive. They are missing because the AI cannot get through a decide call there, so nothing downstream can be
measured. Whatever else is fixed, the counts he asked about are gated on this one call.

**The settle scan is not a per-nation cost, and the earlier floor caveat on that row is withdrawn.** At 4,000 cells with
the same 56% of the land owned in total and only the nation count varying, the settle commands read the map 8,392 /
8,392 / 8,400 / 8,416 times at 1 / 2 / 4 / 8 nations: flat, about 2.1 reads per cell. The settle command walks every
cell on the map about twice per tick whatever the ownership looks like, so those rows are whole-map costs, not floors
that double with the nation count.

**Two cautions on the apply row.** Three reps with a worst-to-median ratio of 1.57 is not a stable measurement, and the
GC criterion applied to the expansion column has to be applied here - ten reps, or a GC-free run - before it is
published. And the per-cell apply cost **falls** with size (14.3 microseconds a cell at 432, 7.1 at 4,000, 5.3 at
8,000): that is a fixed cost spreading over more cells, not the engine scaling better.

**And one open question about the decide column:** whether `decide` runs per nation or once per tick. `decide1.mjs`
measures one call on one nation. At 8,100 tiles that call is 17.36 s, so if the game calls it per nation, two nations
exceed the 30 seconds the design allows for a step before anything is applied.

## 4b. The ranking that stands

The Reviewer's order, accepted by Main. It leads with the AI, because a list that orders 28 ms and leaves 6 seconds is a
defect whatever the numbers say.

1. **Memoize inside `decide` - the candidate first item, with a condition on it.** Lift `settlement()` and
   `ownedTiles()` out of the candidate loop, since they only change when an order is accepted, and compute the enemy
   distance field once per iteration instead of once per candidate. A few lines inside `ai.mjs`: no engine API change,
   no test change, because the loop pays and not the function. **The condition, stated plainly: if memoization brings
   6.169 s down to tens of milliseconds, then the structural items 2 and 3 are not needed for the AI at all, and the
   order becomes memoize, then measure, then decide whether the maintained sets are still worth their price.** Nothing
   is implemented on this page; the counters the measurement agent is running decide whether the condition holds.
2. **The frontier with the nearest distance computed once** (`ai.mjs:242-262`). The structural version of the same
   saving, and the one to keep if memoization does not reach tens of milliseconds. Preferred route changes no API: the
   frontier and the nearest distance are computed inside the AI, once per call, and `expansionCost` keeps its
   signature - it is called from two places in `src` and 18 sites across `tests/unit/expansion.test.mjs` and
   `tests/adversarial/expansion-boundaries.test.mjs`, the two files that prove D-003's cost rule.
3. **Maintained per-nation sets instead of a rescan and a resort** (`ai.mjs:179`, `:245`, `:268`, `:273`, `:292`,
   `:322`). About 17 ms at 16,000 cells. Shared groundwork, and the first thing to re-price once item 1 is measured.
4. **The same family in range 5** (`ai.mjs:295-312`): 64 iterations, each over targets, each calling `nationUpkeep`,
   which walks every owned cell of the nation. Not dominant now. **It returns once range 3 is fixed**, and it is
   recorded here so it is not rediscovered later.
5. **The per-cell polygon work in the draw path, and the renderer behind it** - subject to the zoom decision, because
   the cost is per visible cell and the played zoom is what sets the count. The measured draw column is 9.5 / 1.96 /
   1.19 microseconds per visible cell at 432 / 4,000 / 8,000, so per-cell cost falls with size too; the withdrawn
   16,000 row at 69.80 ms was 4.4 microseconds per cell, more anomalous than this document previously said.
6. **The view model.** Last among the drawing items: what it removes is under 1% of a redraw.
7. **Typed arrays**, after the per-tile byte count is measured, stated as a precondition for the worker rather than a
   speed claim.
8. **The worker**, last.

**Dependent on tick pacing, and therefore an input to the T-021 document:**

- The apply row already costs 42 ms at 8,000 with two nations and no drawing, so if T-021 makes the tick per-frame the
  budget is 16.7 ms and no drawing fix reaches it.
- **The 95.06 ms sum and the 10.5 fps stay withdrawn permanently.** They added a tick to a frame on the assumption of
  one tick per frame, and this document keeps three separate columns precisely so that cannot happen again.

**Still open against this ranking:** the internal breakdown of the decide call (sort, filter, candidate evaluation,
state copying) as confirmation of the mechanism rather than a precondition; ten reps or a GC-free run on the 4,000 apply
row; and the reconciliation of the expansion commands with the apply row, on one state, one operation and one warmup.
The in-tick cost is the AI search, not the engine's `expand()`, which explains part of the gap and not all of it: 94
commands at 0.746 ms is still 70.1 ms against a 28.55 ms apply row, so neither figure is published as a share of a tick.

## 4c. One loop, and the arithmetic that explains both numbers

`src/core/ai.mjs:242-262`, range 3, is a `for(;;)` loop that stops at `:262` when `accepted()` rejects a candidate, so
**its iterations are the accepted expansions** - 76 to 94 a tick. The two accounts of the decide cost given earlier in
this document are the two sides of that one loop, not rivals:

- **per candidate**, inside the loop: `expansionCost`, which sorts and filters through `ownedTiles`, then `canPay`
  leading to `settlement`, `nationUpkeep` and `nationYield` over every owned cell with a string key per cell, and
  `gapTo`, which spreads every enemy cell;
- **after the choice**, still inside the loop: `accepted` leads to `tryOn` and a real `step()`, which calls `expand`,
  `canExpand`, `ownedTiles` again and `expansionCost` again.

So the tick cost is roughly **accepted expansions x candidates x (owned x 2 + enemy cells)**: about **6.4 million**
operations at 432 cells and about **750 million** at 4,000, which is the same formula producing the measured **0.371 s**
and **6.169 s**. **The cause is not a slow engine and not the map representation.** It is recomputing, per accepted
expansion, work that only changes when an order is accepted, and a nearest distance from every candidate over every
enemy cell when one field would answer for all of them.

The limit on this section: it is a reading of the loop checked by arithmetic against two measured points, not a profile.
The internal breakdown would make it a measurement, and the counters the measurement agent is running are what decide
whether item 1's condition in section 4b holds.

## 5. Numbers I do not have

- **Whether `decide` runs per nation or per tick.** At 8,100 tiles it decides the difference between 17.36 s and
  34.7 s a tick.
- **The internal breakdown of the decide call**: sorting, filtering, candidate evaluation, state copying. It would turn
  section 4c's mechanism into a measurement.
- **A stable apply row**: ten reps, or a GC-free run, at 4,000.
- **The reconciliation of the expansion commands with the apply row**, on one state, one operation and one warmup.
- 16,000 and 32,000 for any column. Unknown because the decide call does not finish there, not because the renderer is
  slow - which is the plain answer to the question this study was asked.
- The ownership distribution behind each row, beyond the 28% claim prep. The nation count and the owned cells per
  nation are recorded; the shape of the territory is not.
- The visible-cell count at the zoom the game is actually played at, which is what the draw column costs against.
- Bytes per tile for our state, measured rather than estimated from field counts.
- The owner's device at the top counts.

## 6. What this document does not do

It does not change `src/` or `demo/index.html`, it does not authorise an engine change, it does not move the
ownership unit, and it does not claim the engine is sound. Correctness and determinism of the rules, completeness of
the features, performance under load, and the correctness of the records are four separate questions; this document
answers part of the third one and none of the others.
