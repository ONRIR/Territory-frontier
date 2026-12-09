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

**The top item is section 4-0**, and it is not a cost fix: it is the correctness defect that makes 1,120 build
attempts fail. Read it first. The rest of the ranking is **section 4b**, rebuilt on the measured row and reordered by the
Reviewer. An earlier version of this
section carried its own list, written before any number existed, and it opened with maintained per-nation sets and
said "start here". That list is withdrawn rather than kept beside the measured one: two rankings in one document invite
the reader to follow the wrong one. What survives from it is the reasoning about the worker above, and two structural
answers the measurement did not change - the maintained sets are shared groundwork (4b item 2), and the renderer choice
stays a measurement subject to the zoom decision (4b item 4).

## 4-0. The top of the study: the build loop cannot succeed, and the reason is not cost

This is the first thing to fix, and it is a correctness defect rather than a performance one. **Every one of the 1,120
build attempts fails on purpose**, and the code says why.

`build` has five rejections in order, `buildings.mjs:139-160`: type, ownership, the tile already holds a building, level,
then spend. The AI skips the third itself through `held`; the type and level are valid; the tile is owned by the nation.
**So the only possible failure is `spend`, and `spend` leads to `canAfford` on `stocksOf.gold` - the actual current
balance.** The AI's own check is `canPay(cost) = balance - cost + gross - upkeep >= 0`, which **counts income that has
not reached the treasury**. The AI authorises on expected income, the engine charges the current balance, so the AI says
yes and `spend` refuses, every time. **That is the 1,120.**

Two more defects in the same loop:

- **`canPay` does not depend on the tile at all**, so the `if (!canPay(cheapest.cost)) break;` inside the loop is dead:
  true for the first tile means true for every tile, the break never fires, and the loop is **guaranteed to walk every
  owned tile** as soon as the first build fails.
- **`scratch.buildings.entries()` is called inside the loop per tile**, allocating and sorting on every iteration.

**The fix is three lines:** the cost check moves once, before the loop; it uses the engine's own verdict, `canAfford` on
`stocksOf`, not a net expected formula; and `entries()` is hoisted out of the loop. No API change, no test change, and it
turns 1,120 attempts into at most one. **None of it is written here.**

**The rule that goes with it, and it outlives this fix: the AI may not compute affordability itself. It may only ask the
engine's verdict.** This is the O-5 defect class again - a number computed by one function while the thing that spends
uses another - and a third affordability calculation would spread it rather than fix it.

**Internal consistency the Reviewer checked:** 1,120 = 1,077 + 43, and 156 = 113 + 43, because range 3 runs before
range 4, so the build loop sees the ownership as it stands after the expansion. That is not a counter error.

**With this, the build item disappears rather than improving.** What remains on the AI side is the expansion side - 44
attempts and 348 `ownedTiles` calls per accepted expand - and the general idea of estimating an order's outcome without
a full step per attempt (section 4d).

## 4a. Three parts, measured separately

**Every number here comes from `scripts/bench/results.md` and the counters run with it** (`scripts/bench/`:
`decide1.mjs`, `tick.mjs`, `expand1.mjs`, `scene3.mjs`, `counters2.mjs`, `nations.mjs`), measured 2026-12-07 on Node
v22.23.5, 1 vCPU, at `main @9934ccc`, state shape 2 nations, seed 7, budget 150, 28% of the land per nation, fresh
state per rep.

The governing row is **not a tick**. It measures **applying a prepared order set**: the AI has already decided and the
engine runs the commands. The decide call is three orders of magnitude larger and gets its own column.

| cells | decide (s, one call) | apply (ms, median / worst) | draw (ms, `buildScene`) | owned per nation |
| --- | --- | --- | --- | --- |
| 432 | 0.371 | 6.17 / 6.30 | 4.09 | 113 |
| 4,000 | - | 28.55 / 44.88 | 7.82 | 1,049 |
| 4,096 | 6.169 | - | - | 1,076 |
| 8,000 | - | 42.08 / 53.27 | 9.52 | 2,092 |
| 8,100 | 17.36 | - | - | - |
| 16,000 | **63.664** | - | 16.29 | 4,193 |

**On this table's own numbers the smallest size that breaks the design's budget is 8,000, not 16,000.** One decide call
at 8,100 cells is 17.36 s for one nation, so two nations is **34.7 s a tick** against the 30 seconds the design allows.
**That conclusion no longer holds, and section 4a-2 withdraws it:** it was measured before T-020c, and the same cases
measured after T-020c put 8,000 cells at 12.3 s for both nations. What survives is that 16,000 cells is not a playable
tick.

**The 16,000 row is complete, in three parts.** Decide **158.2 s a tick** - 63.7 s for the first nation plus 94.5 s
for the second, two separate calls. Apply **102.57 ms median, 109.34 ms worst** over three reps, with the caveat that
only **62 of 94 commands were accepted**, because the two order sets were generated independently and collide, so that
figure is a **floor**. Draw `buildScene` **16.29 ms, 34.51 ms worst**, with **4,293 of 16,000 cells** drawn at fit
camera. (An earlier version of this paragraph put two nations at about 127 s by doubling the first nation's 63.664 s;
the second nation's own call is 94.5 s, and the corrected figure stands.) The 16,000 and 32,000 apply and draw rows are unknown **because the AI cannot get
through a decide call there**, not because drawing is expensive - that is the plain answer to the owner's question, and
it is now a measurement rather than an extrapolation.

**The settle scan is a whole-map cost, not a per-nation one.** At 4,000 cells with the same 56% of the land owned and
only the nation count varying, the settle commands read the map 8,392 / 8,392 / 8,400 / 8,416 times at 1 / 2 / 4 / 8
nations: flat, about 2.1 reads per cell. The earlier per-nation floor caveat on that row is withdrawn.

## 4a-2. After T-020c: the same cases measured again, on a slower box

T-020c (the AI asks the engine) landed after this study was written. Its bench
(`loop/tasks/T-020c-the-ai-asks-the-engine/evidence/t020c-bench.md`) measured decision, apply and draw before and after on
**one** box, ten reps a side, so its two columns are comparable to each other and to nothing else.

**The box difference, stated before the table.** That bench ran on a 1 vCPU sandbox about **1.6x slower** than the
2026-12-07 box this study measured on: the same 4,096-cell decide call that took **6.169 s** here took **25.8-27.8 s**
there on the parent commit. A 2026-12-07 figure and a bench figure must therefore never be put in one ratio - the box
difference is larger than most of the changes being compared.

| cells | decision before (s) | decision after (s) | ratio | apply ms, before -> after | draw ms, before -> after |
| --- | --- | --- | --- | --- | --- |
| 432 | 0.899 | 0.166 | 5.4x | 6.7 -> 7.2 | 1.5 -> 3.2 |
| 4,000 | 27.403 | 3.794 | 7.2x | 85.0 -> 58.6 | 46.2 -> 20.2 |
| 8,000 | 68.540 | 12.325 | 5.6x | 183.0 -> 146.0 | 71.2 -> 33.8 |
| 16,000, one nation | 99.694 | 9.527 | 10.5x | 201.9 -> 162.5 | 123.6 -> 72.3 |
| 16,000, both nations | not measurable on that box | 26.602 | - | - -> 275.8 | - -> 80.2 |

Every figure is the median of ten reps; the ranges are in the bench document.

**What that does to the budget claim.** On the slower box, after T-020c, **8,000 cells is 12.3 s for both nations** - under
the 30 s the design allows - and **16,000 is 26.6 s**, still inside 30 s on that box and still not a playable tick. So the
breach moved off 8,000 and the conclusion this study drew from it is withdrawn; what remains true is that a decide call
grows faster than the board and that 16,000 cells is not playable at 26.6 s.

**Where a decide call's time actually goes, now that it has been profiled.** The counters behind section 4b left 11% (and,
on the post-fix code, 69%) unattributed. A CPU profile has no such remainder: at 4,096, 8,000 and 16,000 cells the
**expansion candidate scan is 66.2%** of a decide call at every size (`ownedTiles`, `parseKey`, `expansionCost`), `ai.mjs`
itself 15-17%, the garbage collector 7-13%, and **the settlement 1.7-2.7%** - down from the 84-86% section 4b measured,
which is T-020c's change showing up in the profile. The evidence is
`loop/tasks/T-020c-the-ai-asks-the-engine/evidence/t020c-profile-where-the-time-goes.md`; nothing was optimised on the
strength of it.

**Cautions that stand.** The apply row's three reps with a worst-to-median ratio of 1.57 is not stable; ten reps or a
GC-free run are owed. Per-cell apply cost falls with size (14.3 / 7.1 / 5.3 microseconds at 432 / 4,000 / 8,000), which
is a fixed cost spreading, not the engine scaling. Draw per-cell cost also falls (9.5 / 1.96 / 1.19 microseconds per
visible cell), and the withdrawn 16,000 draw row at 69.80 ms was 4.4 microseconds per cell - more anomalous than this
document first said.

## 4b. Where the decide call's time actually goes - measured by type

One decide call per size, one nation, counters on a copy of `src` with the logic untouched:

| term | 4,096 cells (decide 6,126 ms) | 8,000 cells (decide 19,096 ms) |
| --- | --- | --- |
| `nationYield` | 4,103.2 ms over 4,955 calls (**67.0%**) | 13,075.6 ms over 7,708 calls (**68.5%**) |
| `nationUpkeep` | 1,069.9 ms over 4,956 calls (**17.5%**) | 3,351.5 ms (**17.5%**) |
| `ownedTiles` | 1,555.0 ms, **nested inside both** | 4,811.3 ms, nested |
| step calls | 272.2 ms (**4.4%**) | 976.5 ms (**5.1%**) |
| `enemyTiles` | **2.0 ms in a single call (0.03%)** | - |
| **settlement (`nationYield` + `nationUpkeep`)** | **84.4%** | **86%** |
| **unattributed** | **about 11%** | **about 9%** |

**The columns overlap, and no one should add them.** Both settlement functions call `ownedTiles`, so its time is inside
their totals, not beside them. **The non-overlapping reading is: settlement 84-86%, steps 4-5%, remainder 9-11%.**

**`gapTo` and the enemy-distance field are not a cost at these sizes.** `enemyTiles` is one call and 2.0 ms, 0.03% of the
decide. The concern that the nearest-distance scan over enemy cells would matter does not show up in the wall time, and
it is dropped from the suspected terms rather than kept as a maybe.

**The fix order the numbers support**, with the correctness fix above all of them:

- **First: settlement out of the per-candidate loop.** `nationYield` and `nationUpkeep` run about **4,955 times per
  decide** and only change when an order is accepted. That is 84-86% of the call.
- **Second: memoize `ownedTiles`**, which is nested inside settlement, so its saving is part of the same 84-86% rather
  than additive to it.
- **Third: the step-per-attempt idea** (section 4d), 4-5% today.
- **Above all three: the build affordability bug** (section 4-0), because it is a correctness fix, not a cost one.

**The build loop, which is unchanged and now stronger.** Build attempts are **one per owned cell per decide** - 156 at
432 cells, 1,120 at 4,096, 2,141 at 8,000, or **1.38, 1.04 and 1.02 per owned cell** - and **not one is ever accepted**.
Expand attempts stay at 44 to 50 whatever the size. So the build cost grows with the owned cells while its step calls
stay cheap: **the cost is what each attempt does before it is rejected, not the step itself.**

**First item, now the Reviewer's original suggestion with a measurement behind it:** lift `settlement()` and
`ownedTiles()` out of the per-candidate loop, and compute the enemy distance field **once per iteration** instead of
once per candidate. That is the ~69% plus the 25%. Memoizing `ownedTiles` alone is no longer a separate item; it is part
of this one.

2. **The build loop's three-line fix** (section 4-0): the cost check moved once before the loop, using the engine's own
   `canAfford` on `stocksOf` instead of a net expected formula, and `entries()` hoisted out. It removes 1,120 failing
   attempts, and it is a correctness fix before it is a speed fix.
3. **The frontier with the nearest distance computed once**, and **maintained per-nation sets** (`ai.mjs:179`, `:245`,
   `:268`, `:273`, `:292`, `:322`) - the structural versions, kept as the route if the cheaper ones do not land.
   `expansionCost` keeps its signature: it is called from two places in `src` and 18 sites across the two test files that
   prove D-003's cost rule.
4. **Range 5** (`ai.mjs:295-312`): 64 iterations over targets, each calling `nationUpkeep` over every owned cell.
5. **The per-cell polygon work in the draw path, and the renderer behind it** - subject to the zoom decision. The
   measured draw column is 9.5 / 1.96 / 1.19 microseconds per visible cell at 432 / 4,000 / 8,000; the withdrawn 16,000
   row at 69.80 ms was 4.4 per cell.
6. **The view model.** Under 1% of a redraw.
7. **Typed arrays**, after the per-byte count is measured; a precondition for the worker, not a speed claim.
8. **The worker**, last.

**Dependent on tick pacing, and therefore an input to the T-021 document:** the apply row already costs 42 ms at 8,000
with two nations and no drawing, so a per-frame tick has a 16.7 ms budget that no drawing fix reaches. And the
**95.06 ms sum and the 10.5 fps stay withdrawn permanently.**

**32,000 stays missing, with its reason:** 4 to 6 minutes of decide per nation and 8 to 12 minutes for a two-nation
tick. No half rows.

## 4c. The loop the numbers come from

`src/core/ai.mjs:242-262`, range 3, is a `for(;;)` that stops at `:262` when `accepted()` rejects a candidate. Per
candidate it calls `expansionCost` (a sort and filter through `ownedTiles`), `canPay` (through `settlement`,
`nationUpkeep` and `nationYield`, each walking every owned cell with a string key parse per cell), and `gapTo` (a spread
over every enemy cell). When a candidate is accepted, `tryOn` (`:144`) runs a **real `step()`** on a cloned state - and
`accepted` is reached from six places, which is why attempts far outnumber orders.

`ownedTiles` (`ownership.mjs:28`) is `[...owners.entries()].filter(...).map(([k]) => parseKey(k))`: a copy of the whole
ownership map, a filter, and a string parse per owned cell. The counters put it at a quarter of the call.

The mechanism is therefore **work done per candidate before the candidate is rejected** - 14,952 whole-map copies
(`ownedTiles`, a quarter) and an unattributed two thirds around `settlement` and `gapTo` - with the 1,164 single-command
steps costing only about 5% between them. It is not a slow sort and not the map representation. The measured exponent of the decide call is 1.31 from 432 to 8,100 cells,
1.52 at the top of that range; on that exponent 32,000 would be about 105 s a call against 271 s by a quadratic fit.
Both are extrapolations, and the 16,000 point is measured rather than extrapolated: 63.664 s.

## 4d. The plan the Reviewer priced, recorded as a plan and not as code

**Section 4e is the top of the study and the first item is the specific loop it measures. This section is the general
shape that loop sits inside** - how an order's outcome stops needing a full engine step - and it is a plan, not a first
item, because the numbers point at one loop, not at the idea in the abstract.

**The problem is not that a step is expensive. It is that the AI uses the engine as a search tool.** 1,164
single-command steps for 44 accepted orders is **26 attempts per accepted order**. What those attempts do before
rejection is about **95%** of the call - a quarter in `ownedTiles` and about two thirds in `settlement` and `gapTo` -
while the 1,164 steps themselves are about **5%**. Halving the price of a step saves about 2.5%, so **the governing
number is the attempt count and the work per attempt, not the step price.**

**Frontier growth, measured.** At 441 cells: 8,432 `ownedTiles` calls over 87 expands, **97 per expand**. At 4,096:
14,952 over 94 expands, **53 per expand**. The candidates grow **1.6x** while the cells grow **9.5x**, which is why the
measured exponent is 1.31 rather than 2, and why the formula needs no calibration - only one counter.

**Input that has since arrived:** the attempts split by type and their wall time, in section 4e, and the reason the
build attempts fail, in section 4-0. What is still missing is the split of the ~69% between `settlement` inside
`canPay`, `gapTo` and `enemyTiles`.

**Layer one, no new API at all.** Stop using `accepted()` as a search loop. The 26 attempts per order come from loops
that try until something succeeds: range 4 walking every owned tile until a build succeeds (`ai.mjs:273-277`), range 5
with 64 iterations times 3 targets (`:295-307`), and range 2 bisecting a count. Replace each loop with one judgement
per candidate and a single `accepted()` on the winner, which takes the 1,164 attempts to roughly 50-80 and removes most
of the work those attempts do before rejection.

**Layer two, only if still needed: extract guards.** `expand` already costs zero, because `canExpand` is exported and
checks without mutating. `build` and `upgrade` need a `canBuild` extracted out of `build` - one implementation with two
callers. `buildings.mjs` is imported by 7 test files and no existing test changes, because behaviour is identical, plus
one new test that the guard and the implementation return the same verdict and that changing the guard alone fails.
`recruit` is the same shape with `canRecruit`. For `move` there is no guard and acceptance depends on combat, but the AI
already computes `powerOf` for both sides before the call (`:199-203`) and `supplyAt` is exported, so the bisection at
`:224-230` can compute the minimum acceptable count without a step and call `accepted` once.

**Separately:** `settlement` inside `canPay` is recomputed per candidate though it only changes on accept. Memoize it
within one order. It is part of the 25.5%.

**Prohibition, and it belongs in the record:** the AI must never estimate acceptance with logic written by hand inside
`ai.mjs`. That is the same defect the repo already has a test against - a number printed by a function other than the one
the criterion names. The guard must be the same code the implementation calls, or there are two versions that drift
silently.

## 4e. The attempts, split by type - measured

One decide call, one nation, same seed and prep, counters on a copy of `src` with the logic untouched:

| cells | owned | decide ms | attempts | expand / build | accepted | `canExpand` calls | `ownedTiles` calls | per accepted expand | `tilesInOrder` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 432 | 113 | 371 | 200 | 44 / 156 | 43 expand + 1 end-step, **no build** | 44 | 6,001 | 140 | 50 |
| 4,096 | 1,077 | 5,916 | 1,164 | 44 / **1,120** | 43 expand + 1 end-step, **no build** | 44 | 14,953 | 348 | 50 |
| 8,000 | 2,092 | 19,228 | - | 44-50 / **2,141** | same | - | - | - | - |

**Wall time, by type:** at 4,096 the expand steps sum to 11.9 ms and the build steps to 262.4 ms - 4.6% of the
6,018 ms call - and at 8,000, 26.4 ms and 991.1 ms, 5.3% of 19,228 ms. **The attempts are cheap. What each attempt does
before it is rejected is not**, and that is the term the first item in section 4b attacks.

**Build attempts are one per owned cell**: 156 / 1,120 / 2,141 at 432 / 4,096 / 8,000 cells, or 1.38 / 1.04 / 1.02 per
owned cell, and **none is ever accepted**. Expand attempts stay at 44 to 50.

**This is the top of the study, and the rest of the ranking hangs off it.** Three things follow from the table:

- **The attempts are almost all build, and every one of them fails.** 1,120 of 1,164 at 4,096 cells, none accepted.
- **The expand side does not grow at all**: 44 attempts and 44 `canExpand` calls at both sizes. The `expansionCost`
  path is not where the attempts go, so the per-candidate cost model is right and its total was attributed to the wrong
  loop.
- **The term that grows 7.2x from 432 to 4,096 cells is a loop of build attempts that all fail, and section 4-0 says
  why: the AI authorises on expected income while the engine charges the current balance.** The fix is three lines in
  that loop, not a cache and not a pre-check - and what each attempt costs before rejection is attacked separately by
  item 1 in section 4b.

**The step-per-attempt framing stays correct and is now located:** 26 attempts per accepted order, almost all of them
build - and the steps themselves are only about 5% of the call. **Memoizing `ownedTiles` is a quarter and is part of the
first item, not an item of its own.**

**The prohibition stands, and it is what the pre-check has to obey:** no hand-written acceptance estimate inside
`ai.mjs`. `canBuild` is extracted out of `build` and `build` calls it - one implementation, two callers - with a new
test that the guard and the implementation return the same verdict and that changing the guard alone fails.

## 5. What is still open

- **The 30 s budget claim is withdrawn** (section 4a-2): after T-020c, 8,000 cells is 12.3 s for both nations on a box
  1.6x slower than this one. 16,000 cells at 26.6 s is still not a playable tick, and that is the figure to carry.
- **Ten reps on the 432 and 8,000 real-tick rows have still not run.** Both rows are three reps in `results.md`; only the
  4,000-cell tick has its ten (22.98 ms median, 38.98 worst). `scripts/bench/NEXT.md` carries this as open, and it is
  still open.
- **The 32,000 decide/apply/draw row** needs 8-12 minutes of decide and has not been run.
- **The play-zoom `buildScene`** waits on the zoom the owner actually plays at; the draw column is measured at fit camera.
- **The phone page importing the real module** (single file, five clocks) is not built, so nothing here has run on a
  device.
- **The wall-time split of settlement and gapTo is closed**, not open: the CPU profile in section 4a-2 attributes 100% of
  a decide call, and settlement is 1.7-2.7% of it.

**`scripts/bench/NEXT.md`** tracks where the measurement stands and what is open, and `scripts/bench/results.md` is the
file every 2026-12-07 number here is cited from. The 2026-12-08 and 2026-12-09 figures come from the T-020c evidence
directory and are named where they appear.

## 6. What this document does not do

It does not change `src/` or `demo/index.html`, it does not authorise an engine change, it does not move the
ownership unit, and it does not claim the engine is sound. Correctness and determinism of the rules, completeness of
the features, performance under load, and the correctness of the records are four separate questions; this document
answers part of the third one and none of the others.
