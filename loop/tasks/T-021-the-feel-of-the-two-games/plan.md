# T-021 - the plan, and what it costs

**Author:** Muse, Architect. **Requester:** Main, on the owner's direction in
`docs/design/direction-2026-12-07-the-feel-of-the-two-games.md`. **Round:** plan round 0.

**Status: authorised on 2026-12-10, and this round is the rewritten plan.** The owner authorised T-021 and set its
mandate in six points, recorded below. No file under `src/` or `tests/` moves in this round (A4): the plan is reviewed
first, and the code travels stage by stage in `IMPLEMENTING` with the gate green at each submit.

The longer argument, revision 3, is `docs/design/plan-2026-12-07-the-real-time-arc.md`. This document is the plan of
record for the task: it re-measures every number it uses against the tree as it stands today, answers the seven
questions in the requester's order, and maps each acceptance criterion to the section that satisfies it. Where today's
numbers differ from revision 3's, this document says so and uses today's.

## The owner's mandate of 2026-12-10

He authorised T-021 and said what it is for: **the feel of the two games, not preserving the role-system numbers.** His
six points, and where this plan answers each:

| # | his point | where this plan answers it |
| --- | --- | --- |
| 1 | march speed, growth rate and the cap become constants in one place that is easy to change | 2.1, `src/core/dials.mjs`, D-006 |
| 2 | infantry cross the map in about two minutes, not twelve, and the final number is his after he sees it | Q4, D-007 |
| 3 | recruit cap 1 per tile for now, with an area-linked global cap prepared as an alternative to compare | 2.3, D-008 |
| 4 | the AI decision must not run on the render thread - a worker or a split - worst case measured, machine named | 2.5, Q7, D-009 |
| 5 | a video on his Realme 10 after the march phase, before anything else proceeds | 7, the gate at the end of stage 5 |
| 6 | `main` stays frozen, no merge | 13 |

He also corrected the record and he is right: this plan passed review at 5/5 while carrying a cap of 3 against his rule of
1. The combination was the failure - a plan can be internally consistent and still contradict the person who owns the
game. The cap is 1 in this plan, and in `docs/design/plan-2026-12-07-the-real-time-arc.md` on **`loop/main` since
`e1287d1`**. `main` itself is still `7dbc2638` and still carries 3; nothing is merged to it (his sixth point), and no
number below reopens a number he set.

**Which ref every number below was read from.** The tree counts and the file line numbers are from
`.worktrees/architect` at `a23d90d`, which is `agent/architect` with `loop/main` at `e1287d1` merged in. The timings are
from the runs named beside them, on the box named beside them, and never carried across from another box or another ref.

## 0. The three rules, in one paragraph each

1. **Real time.** The step stops being the only unit of time. A clock advances the state ten times a second, and a step
   becomes a window of 300 ticks - still 30 seconds of game time, so every balance number in the tree keeps its meaning.
   Commands carry the tick they were issued on; `step()` keeps its name and its meaning for the harness and the tests.
2. **A share of the force.** Sending men names a share - 25, 50, 75 or 100 percent - not a count, and the share is
   resolved at execution against the stack the order actually meets. Recruiting still names a count, because raising men
   buys a number of them.
3. **Growth with territory and resources.** A nation raises men over time: a muster point counts tile-seconds, one man
   per 300 tile-seconds, paid for through the same `spend` the recruit uses, spilling outward from the centre when its
   tile is full, to a ceiling of one man a tile.

His first point cuts across all three: the march pace, the growth rate and the cap are **three constants in one module**
(`src/core/dials.mjs`, D-006), so changing one is a one-line change with its unit in the name and its consequence in the
tests, instead of a number to hunt for in three files.

Each rule is placed in section 2, with the modules and call sites it changes and the criteria it re-baselines.

## 1. The baseline, measured today

Every number below is a run, with its command. Today is 2026-12-10 and the tree has moved since revision 3 was written,
so these are not the design document's numbers.

```
node agents/muse/evidence/t021-share-and-clock.mjs      # the match, the shares, the clock, the drawing
node agents/muse/evidence/t021-criteria.mjs             # the criteria the change re-baselines
```

- **The step is the only unit of time.** `src/core/simulation.mjs:112` applies an ordered command list, settles the
  economy for the nations that sent `end-step`, and adds one to the tick. The harness loops it (`src/core/match.mjs:104`)
  with `STEP_LIMIT = 40`, and a step is 30 seconds of game time (T-008's D-005).
- **A match, measured.** Seed 7, 40 steps, a draw at the limit: **1970 orders**, 29 at the fewest in a step, **49.25 on
  average**, 94 at the most. One step costs **2.88 ms** at the median and 12.06 ms at the worst; one command costs
  **64.4 µs** at the median. These four timings and the redraw below are the committed run's numbers, taken on this
  box, which is slower than the box the 2026-12-07 baseline was taken on; the reviewer's box gave higher figures for
  the same run and the conclusion does not change at either. Two settlements a step, one per nation.
- **A force is an exact integer on a tile.** `recruit` and `move` take a `count` that must be a positive integer
  (`src/core/commands.mjs:64-71`). Measured: **1190 stack observations** over the match, the largest stack 95 men.
- **A move teleports.** `move` (`src/core/army.mjs:149`) resolves its fight inside the command; the men are on the
  destination tile before the command returns.
- **The map draws no force at all.** `src/render/scene.mjs` and `src/ui/draw.mjs` do not mention units. The card prints
  one total (`src/ui/snapshot.mjs:199`); at tick 12 the measured state is 83 men of p1 in 20 stacks on 20 tiles, and not
  one of those stacks is drawn on the map.
- **One redraw, measured.** At 393x852 a full screen is a **201,333 byte** SVG string built in **24.96 ms** at the
  median (201,277 bytes at 844x390). That number decides question 7, and it is not the simulation.
- **The land.** 400 land tiles; at the end of the match p1 holds 150 and p2 250, with p1's army at 218 men.

**Drift from revision 3, said plainly.** Revision 3's table was taken on 2026-12-07 22:15: 31 source modules, 62 test
files, 42 criteria in the eight files, 43.6 orders a step, 79.5 µs a command, 1065 stack observations, a 182 KB and 19 ms
redraw. Today, read at `a23d90d`: **34 source modules, 80 test files, 45 criteria in those files, 49.25 orders a step,
64.4 µs a command, 1190 stack observations, 201 KB and 24.96 ms.** The shapes hold and the counts moved; every figure this document uses is
the one measured today, and the section below says where each came from.

## 2. The three rules, placed

### 2.1 Real time, and where it enters the engine

**Not touched:** `hex.mjs`, `map.mjs`, `combat.mjs`, `supply.mjs`. Distance, adjacency,
terrain factors and the fight formula stay byte for byte what they are; the grid ruling is the owner's and this plan does
not reopen it.

**What changes, by file and call site:**

| file | call site | change |
| --- | --- | --- |
| `src/core/dials.mjs` (new) | - | the dials in one place and nothing else: `MAP_WIDTH` and `MAP_HEIGHT` (declared here; 24 and 18 until stage 4, 72 and 54 after it, D-010, D-012), `MARCH_TICKS_PER_HEX`, `TILE_SECONDS_PER_MAN`, `GARRISON_CAP_PER_TILE` with `GARRISON_CAP_STACK_PER_TILE`, `GARRISON_CAP_MODE` and `GARRISON_CAP_TOTAL_PER_TILE`, `AI_DECISION_SECONDS`, plus `TICKS_PER_SECOND` and `TICKS_PER_STEP` which each of them is measured in |
| `src/core/clock.mjs` (new) | - | the settlement window and march arrivals, read from `dials.mjs` |
| `src/core/simulation.mjs` | `step()` at :112, the `end-step` branch at :82 | `advance({ state, commands, ticks })` becomes the primitive; `step()` becomes `advance` over one step so the harness and every existing scenario test keep working; the economy is reached from the clock |
| `src/core/commands.mjs` | `validateCommand` :64 | commands carry `at`, the tick they were issued on; a command naming an earlier tick is refused |
| `src/core/economy.mjs` | `stepEconomy` | called at the step boundary from the clock instead of from the command |
| `src/core/match.mjs` | :19 `MATCH_SETUP`, :104 `STEP_LIMIT` | `MATCH_SETUP` reads `MAP_WIDTH` and `MAP_HEIGHT` from `dials.mjs` instead of its own 24 and 18; the harness's loop becomes a clock loop; the limit becomes match time |
| `src/core/expansion.mjs` | `expansionCost` :14 | computed once per nation per tick and read by the cycle's claims, instead of once per claim (2.6, D-011) |
| `src/core/ownership.mjs` | the owned-tile list | read through the index once a tick instead of rebuilt per claim (2.6, D-011) |
| `src/core/ai.mjs` | `decide` :154 | the function stays pure and synchronous; where it runs changes. The page hands it a clone of the state and receives orders, so `decide` needs no change beyond the request shape (2.5, D-009) |
| `src/core/ai-request.mjs` (new) | - | the message the decision travels in, pure and cloneable, so the worker and the fallback cannot disagree about its shape |
| `src/core/ai-worker.mjs` (new) | - | the worker's entry: one request in, one order set out, no state of its own |
| `src/ui/ai-offthread.mjs` (new) | the page's decision call | builds the worker from the page's own inlined engine, falls back to the same call on the main thread when it cannot, and reports which path ran |
| `src/ui/screen.mjs` | the page loop | the loop calls `advance` and draws; the play screen has **no time control of any kind** (the owner's ruling, revision 3) |
| `demo/build.mjs` | the page's tail | becomes the loop |

**Criteria this re-baselines:** T-011 A1 (a step advances the tick by exactly one), T-014 A2 (the next-turn command
advances the tick), T-016 A4 (the chip delta follows an accepted end-step), T-018 A2 (a match decides inside the step
limit), T-013 A3 (the AI reaches an ending within the step limit), T-015 A1 and A3 (the ledger moves by the step's net;
the invariant holds at every step), T-003 A6 and A10 (INCOME/TURN, and the strip's turn number).

**Determinism.** The clock is simulated, never read from a wall clock (D-003). A replay is still `(seed, log)`, and the
log now carries the tick each command was issued on.

### 2.2 A share of the force, and what it does to a stack

- `{ type: 'move', playerId, from, to, unit, share }` with `share` one of `SHARES = [25, 50, 75, 100]`.
- Resolved at execution: `count = share === 100 ? n : max(1, min(n - 1, floor(n * share / 100)))`, where `n` is the stack
  at that moment.
- **Why the floor of one is a measured decision, not a preference.** Over the match's 1190 stack observations:

  | share | stacks that are not a whole number of men | stacks that floor to zero |
  | --- | --- | --- |
  | 25% | 1026 (86.2%) | 591 |
  | 50% | 730 (61.3%) | 359 |
  | 75% | 1026 (86.2%) | 359 |
  | 100% | 0 | 0 |

  A share that sends nothing is a press whose effect the player cannot see. So a share below 100 sends at least one man,
  and a stack of one cannot be split: it sends its one man.
- **The log line changes shape**: `move p1 5,16 5,17 infantry 50%` in place of a count. `COMMAND_TOKENS`, `KEYS`,
  `commandLine` and `parseCommandLine` move together, and a line carrying both a count and a share is refused rather
  than read one way.
- **Files:** `src/core/commands.mjs`, `src/core/army.mjs` (the `move` resolution at :149), `src/core/commandlog.mjs`,
  `src/ui/snapshot.mjs`. **Criteria:** T-011 A3 (the log round-trips through its own serialisation).

### 2.3 Growth with territory and resources, and the cap the owner set at one

- **The centre.** A `muster` command names one owned land tile as the nation's muster point. It is sent once and can be
  changed by sending it again.
- **The rate.** `state.muster[playerId]` counts **tile-seconds**: every second it grows by the number of tiles the
  nation owns, and at `TILE_SECONDS_PER_MAN = 300` the nation raises one man, paying the recruit price through the same
  `spend`. At the measured 150 tiles that is 0.5 men a second, 30 a minute.
- **The spill.** The man is raised at the first tile with room in a breadth-first walk outward from the centre over the
  nation's own land, ordered by hex distance from the centre and then by tile key `q,r`, so the order is fixed and a
  replay reproduces it. A single muster point therefore never throttles growth.
- **The capacity: one man per tile, his rule of 2026-12-09.** A tile holds at most `GARRISON_CAP_PER_TILE = 1` man of
  the raised kind, in this plan and in `docs/design/plan-2026-12-07-the-real-time-arc.md` on `loop/main` since `e1287d1`.
  The constant lives in no engine file today: `src/core/army.mjs` has no per-tile stack cap at all, so this is a rule the
  build adds rather than one it changes. What it costs, said plainly: the raised army's ceiling is one man per owned tile,
  so at 150 tiles the muster fills every tile in about five minutes at 0.5 men a second and then stops. The capacity, not
  gold, binds first; the earlier claim here that the cap is "a backstop, not a throttle" was true of 3 and is not true of
  1, and it is withdrawn.
- **The area-linked alternative he asked to compare against, built as a dial and not a second system (D-008).**
  `GARRISON_CAP_MODE` reads `'per-tile'` today. Set to `'area'`, the nation's ceiling becomes
  `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` men in total - the same 150 men at 150 tiles - and any one tile may then
  hold up to `GARRISON_CAP_STACK_PER_TILE = 3` of them. Three names, because the two modes need different ceilings and one
  name cannot be both: `GARRISON_CAP_PER_TILE = 1` is the per-tile mode's ceiling and the owner's number,
  `GARRISON_CAP_TOTAL_PER_TILE = 1` gives the area mode its total, and `GARRISON_CAP_STACK_PER_TILE = 3` is the stack the
  area mode allows and the per-tile mode refuses. Reading the alternative off `GARRISON_CAP_PER_TILE` was the error
  O-1 found: at 1 the two modes are one rule under two names, and at 3 the default holds three. Same ceiling, different
  distribution: under `'per-tile'` the army is spread thin by construction, under `'area'` it can mass on one front and
  leave another bare. That is the comparison he asked for, and it is one branch in the muster over three constants, so
  the two can be played side by side in the demonstration instead of argued about. **The test that separates them, as O-4
  corrected it:** three owned tiles, mode `'area'`, all three men on one tile - the ceiling is 3, the stack is 3, and the
  nation is exactly at its total, where the per-tile mode refuses the second and third man on that tile. Two owned tiles
  cannot show it: with `GARRISON_CAP_TOTAL_PER_TILE = 1` two tiles are a ceiling of 2, so three men on one tile is outside
  the total by construction and the assertion would fail against correct code.
- **No banked burst, and the pool resumes the moment there is room.** If every owned tile is full, the pool stops at one
  man's worth - 300 tile-seconds - instead of accumulating, and the fraction below a man stays where it is. The moment a
  tile frees, the banked man is placed there and the count resumes from zero: nothing raised is lost, and nothing
  accumulates without a limit.
- **What is raised:** `infantry`, the cheapest line unit. Everything else still comes from `recruit`.
- **Files:** `src/core/army.mjs`, `src/core/economy.mjs`, `src/core/simulation.mjs`, `src/core/commands.mjs`,
  `src/core/ai.mjs` (the AI sets a muster point). **Criteria:** T-013 A4 (the treasury is never negative), T-015 A2 (the
  chip's delta, the card's number and the ledger are one number).

### 2.5 The four budgets, kept apart

The owner's decision of 2026-12-09 removes the fixed distribution of the AI's decision over the clock's ticks - the "8
candidates a tick" of the earlier note - and asks for four costs to stay separate instead of being folded into one "step
budget". They repeat at different rates, so one number hides which of them is spending the time.

| budget | what it is | how often it is spent | measured on this box (Node v22.23.5, 1 vCPU; the decision row on 2026-12-10, the rest on 2026-12-09) |
| --- | --- | --- | --- |
| the tick | the engine's work for one 100 ms tick | ten times a second | at 3,888 cells, two nations: **3.22 ms** fixed, and **124.85 ms** when the step carries the AI's own 792 orders for the cycle (2.6, D-011); the whole 30-second step is 7.09 ms at 432 cells and 77.13 ms at 16,000 (worst 125.24) |
| the drawing | building and painting what is on screen | at the redraw rate, at most 4 map redraws and 1 HUD redraw a second (Q7) | 12.35 ms at 432 cells, 86.31 at 4,000, 164.86 at 8,000, 286.93 at 16,000, whole map fitted at 393x852; the page's own full redraw is 24.96 ms |
| the AI's decision | one whole decision for one nation | once per 30-second cycle, in a worker (D-009) | **worst case, not the median**: 4,834 ms at 4,000 cells once the AI's own orders have grown the nation, against 138 ms on the bench's fresh state (Node v22.23.5, 1 vCPU, 2026-12-10, `agents/muse/evidence/t021-freeze-harness.mjs`) |
| the 30-second cycle | whether every nation's decision and orders completed inside the cycle with nothing carried over | once per cycle | 0.060 s for two nations at 432, 1.252 s for two at 16,000, against a 30-second cycle |

- **In his words: once every few seconds, in a worker, nation by nation, not on every tick (D-009).** The clock ticks
  ten times a second and the decision is not part of any of those ten. `AI_DECISION_SECONDS` is the dial for how often it
  runs and `ai-worker.mjs` takes one nation per message, so the two nations never share a block. The measurement sets the
  floor: at 3,888 cells one decision costs 246 ms on the fresh state and 3.4 to 5.5 seconds once the AI's own orders have
  grown the nation, so a nation cannot decide more often than every few seconds, and the cadence in force until he sets it
  is the 30-second cycle the economy already settles on.
- **The decision's cost follows owned tiles, not map size.** The figure on the record until
  2026-12-10 was 132 ms at 4,000 cells: one decision on the bench's prepared state, before any of the AI's own orders had
  landed. In a loop the AI expands - 738 expand orders in one cycle, the nation going from 1,048 owned tiles to 1,833 -
  and the next decision costs **4,834 ms** on the same box, with 16,600 ms measured at the third cycle of a longer run.
  So the number that matters is the worst decision in a running match, and it is seconds. That is why the decision moves
  off the render thread instead of being squeezed, and why the plan's rule is worst case on a named machine.
- **The decision leaves the render thread (D-009).** `decide` is a pure function of a state and a seed, so it runs in a
  worker: the page posts a clone of the state, the worker answers with an order set, and the next `step` applies it and
  validates every command as it always does. A worker built from a Blob of the page's own inlined engine was verified to
  construct and answer from a `file://` page before this was written (`blob-ok 42`, Chrome 157 headless), because a page
  that opens from a file manager with no server is the owner's requirement (D-006). Where a worker cannot be constructed,
  the page makes the same call on the main thread, and that fallback is a tested path rather than an accident: the
  measurement reports which of the two ran.
- **The longest continuous block is the page's number, not the total.** Two nations deciding back to back in one loop
  block the page for the sum; a yield between the two nations caps the block at the longer single decision. That is why
  the table lists the per-nation figure and the cycle figure separately, and why stage 4's test measures the longest
  block on the phone.
- **Nothing in this table is a promise about the phone.** Every figure is Node on the loop's box. The phone measurements
  are stage 4's (the decision and the frame gap) and stage 6's (the drawing budget), and these are the numbers they will be
  compared against.

### 2.4 The modules the change touches, counted

**Seventeen source modules, eleven existing and six new**, and the two demo files:

`src/core/dials.mjs` (new), `src/core/clock.mjs` (new), `src/core/march.mjs` (new), `src/core/ai-request.mjs` (new),
`src/core/ai-worker.mjs` (new), `src/ui/ai-offthread.mjs` (new), `src/core/simulation.mjs`, `src/core/economy.mjs`,
`src/core/army.mjs`, `src/core/commands.mjs`, `src/core/commandlog.mjs`, `src/core/match.mjs`, `src/core/ai.mjs`,
`src/core/expansion.mjs`, `src/core/ownership.mjs`, `src/ui/screen.mjs`, `src/ui/snapshot.mjs`, `demo/build.mjs` and the
`demo/index.html` it generates.

The count moved from eleven in two steps. His first and fourth points add six modules: one so the dials are in one place,
and three small ones so the decision leaves the render thread rather than `ai.mjs` being rewritten. His condition on the
step's cost adds no module and brings two existing ones in - `expansion.mjs` and `ownership.mjs` - because the profile of
the step at 3,888 cells puts half of it in `expansionCost` recomputed per claim (2.6, D-011).

### 2.6 The density he set, and the two conditions he attached

**The density is a dial (D-010).** On 2026-12-10 the owner set the target at **72x54, 3,888 hexes**, and said the density
must be a changeable constant rather than a buried number. `MAP_WIDTH` and `MAP_HEIGHT` are declared in `dials.mjs` in
stage 1 at today's 24 and 18, `src/core/match.mjs:19` reads them instead of its own literal, and the switch to 72 and 54 is
stage 4's (D-012). The guard test that fails if a dial is declared anywhere but `dials.mjs` covers both names. At 72
columns across the 393-pixel phone a cell is **5.5 pixels wide**, which is the drawing's problem and stage 6's, named here
so it is not discovered there.

**Condition one: the step itself comes down, not only the AI.** Measured at 3,888 cells, two nations, on this box (Node
v22.23.5, 1 vCPU, 2026-12-10) with `node agents/muse/evidence/t021-cost-table.mjs 432 3888 4000` and the split run in
`evidence/`:

| what the step carries | at 3,888 | at 432 |
| --- | --- | --- |
| no commands at all | 0.03 ms | - |
| the two nations' `end-step` only | 3.22 ms | 2.17 ms |
| the cycle's 742 orders, on the state the previous cycle grew | 105.1 ms | - |
| the next cycle's 792 orders | **124.85 ms** | - |

The tick's fixed cost at 3,888 is **3.2 ms** and the rest is **about 150 µs a command**: 792 claims, each paying
`expansionCost` again. A profile of that run (`node --cpu-prof`, 10,442 samples) puts **49.2% in `expansionCost`**, 7.6% in
`parseKey`, 7.5% in `ownedTiles`, 5.8% in `nationYield` and 4.8% in `tileAt`. The 122.5 ms he was shown is this same
quantity - a step carrying a grown nation's order set - and not a property of the map's size.

**The target, and his phone is what checks it.** At 3,888 cells on his Realme 10: the fixed step at most **5 ms**, a
command at most **50 µs** (a third of today's), and a cycle of 800 orders at most **45 ms**. Stage 4 runs the same harness
on the phone and reports those three numbers with the machine named; the loop's box is the reference, not the verdict.

**Where the switch to 72x54 lands, and why not in stage 1 (O-3, D-012).** Stage 1 lands `dials.mjs` with every name
present and the density still at **24x18**, so its claim that the whole suite is unchanged is true and the gate stays at
about 34 s. The switch to 72x54 lands in **stage 4**, in the same commit as the worker, the decision cadence and the step's
per-order payment, because those are what pay for it: a 40-step match at 3,888 takes 61.4 s on this box, and the AI's
decision there is seconds. Two things travel with the switch: the demonstration's expectations are re-taken at 72x54
(section 5's numbers are the 432-cell run), and the two test files that build from `MATCH_SETUP` -
`tests/unit/match-ai-versus-ai.test.mjs` and `tests/unit/screen-ending.test.mjs` - take a 24x18 setup of their own instead
of the game's, so the suite keeps its assertions and its cost and no criterion is re-baselined by a density change. The
march and the video follow in stage 5, which is where his gate sits, so the video shows his map rather than the old one.

**How it comes down, taken from the profile.** `expansionCost` is a function of the nation's border and the tick, and it
is being recomputed for every claim, so the first change is to compute it once per nation per tick and let the cycle's
claims read it; the owned-tile list and the tile lookup are then read once a tick through the index instead of rebuilt per
claim, which is the next 20% of the profile. That touches `src/core/expansion.mjs` and `src/core/ownership.mjs` and leaves
`hex.mjs` and `map.mjs` untouched. The test holds the shape rather than a millisecond: 800 claims in one step cost at most
one expansion scan plus 800 indexed writes, and the cached value equals the uncached one for every claim of a cycle, so
the property survives a slower box where a millisecond budget would not.

**If the phone misses it, that is a report and not a silent change.** The drawing at 3,888 is 70 ms on this box, so the
100 ms tick cannot hold a full redraw and the orders at once; that is what the redraw rules and the one-path-per-nation
fallback in Q7 are for. If stage 4 or 6 still misses, the plan stops there with the three measured numbers and the two
ways to hold a tick at this density - a longer tick, or fewer drawn cells - and the owner picks. Neither is decided here.

**Condition two: the decision is not on a tick.** The clock ticks ten times a second, the decision is not part of any of
those ten, and it runs nation by nation in a worker (2.5, D-009). The cadence is `AI_DECISION_SECONDS`; the measured
decision at 3,888 is 246 ms fresh and 3.4 to 5.5 seconds grown, which is the floor under any cadence and the reason the
worker is not optional.

## 3. The cost, counted today

| what | count | the command that produces it |
| --- | --- | --- |
| source modules in the tree | 34 | `find src -name '*.mjs' \| wc -l` |
| lines in all of `src` | 6541 | `find src -name '*.mjs' -exec wc -l {} + \| tail -1` |
| **source modules the change touches** | **17** (11 existing, 6 new) | the table in 2.4 |
| demo files | 2 | `demo/build.mjs` and the `demo/index.html` it generates |
| test files in the tree | 80 | `find tests -name '*.test.mjs' \| wc -l` |
| **test files that import a touched module** | **60** | `git grep -l -E "(simulation\|match\|ai\|commands\|commandlog\|army\|economy\|snapshot\|screen\|expansion\|ownership)\.mjs" -- tests \| wc -l` |
| test files that import none of them, and must pass unchanged | 20 | 80 minus 60 |
| files that reference the tick, the settlement or the step today | 8 | `git grep -l -E "\.tick\|stepEconomy\|end-step\|\bstep\(" -- src \| wc -l` |
| **existing criteria re-baselined** | **14**, of 45 in the 8 files that own them | `node agents/muse/evidence/t021-criteria.mjs` |

The fourteen, by task and letter: T-003 A6 and A10, T-011 A1 and A3, T-013 A3 and A4, T-014 A2 and A6, T-015 A1, A2
and A3, T-016 A4, T-017b A2, T-018 A2. The script prints each with its reason and fails if a name does not exist in its
file.

**What this count does not cover**, said out loud: interception (4.5), the ownership layer drawn as one path per nation
(7), terrain slowing a march (4.4), and anything the owner adds after seeing a march. The count is of the six stages as
written; if a stage is dropped the count falls with it.

## 4. The seven questions, in the requester's order

### Q1. How the engine becomes real time without breaking the hex systems

Section 2.1. `hex.mjs` and `map.mjs` are not in the touched set; 20 of the 80 test files import none of the touched
modules and must pass unchanged, and the 60 that do import one import it for behaviour this plan does not move - the
ownership index gains a read path, not a rule. `step()` keeps its name and meaning, so every existing scenario test runs
against the new engine unchanged. Cost: 17 modules, 11 of them existing, and 8 of those already reference the tick, the
settlement or the step.

### Q2. How army and resource growth is computed per second

Section 2.3 for forces. For resources: every income in the tree is an integer per step, and a rate with a fraction needs
a remainder or the treasury loses money. Measured over the match: net gold **372.08 a step**, which is **12.40 a
second**. Flooring each second and dropping the remainder would have paid **475 gold** over the match instead of
**496.1**, losing **21.1 gold, 4.3%** of the income. So the rate carries an integer remainder per nation and per
resource: the settlement credits the whole units and keeps the rest. `nationRate` is the pure function, `applyIncome`
stays the writer.

### Q3. How sending 25, 50, 75 and 100 percent of a force works

Section 2.2, with the measured floor table. The share is resolved at execution because in real time an order waits in
the queue across ticks, so a count computed when the player pressed is stale when it runs and the log would stop
reproducing the match. Cost: 4 modules, 1 re-baselined criterion (T-011 A3).

### Q4. How units move between hex tiles

- **A march is a path of adjacent hexes.** `state.marches` holds `{ playerId, from, to, path, unit, count, points,
  departTick, arriveTick }`. The path is a breadth-first search from `from` to `to` over the mover's own land, with the
  last hop allowed onto the destination, and it is at most the unit's `speed` in hexes.
- **The force walks, and how fast is one constant (D-007).** Each hop takes `MARCH_TICKS_PER_HEX` ticks and the march
  stands on the hex it has reached. Today's arithmetic is `TICKS_PER_STEP / speed` = 300 ticks a hex, one hex per 30
  seconds, which crosses the 24-column map (`MATCH_SETUP` in `src/core/match.mjs:19`) in **12 minutes**; `TICKS_PER_STEP`
  and `TICKS_PER_SECOND` are names this plan introduces in `dials.mjs`, and the 30 seconds a step they encode is T-008's
  D-005 with no constant behind it in the tree. His target is **about two minutes**, and his density is **72 columns**
  (D-010), so 120 seconds over 72 hexes is 16.7 ticks a hex at 10 ticks a second: **`MARCH_TICKS_PER_HEX = 17`**, a
  crossing in 2 minutes 2 seconds. The earlier 50 was derived from the 24-column map and would be six minutes at his
  density; the number follows the crossing time he named. It is one constant in `src/core/dials.mjs`, and the final
  number is his after he watches a force march at several distances.
- **It may not cross enemy ground.** Only the final hop may land on another nation's tile, which is the attack, so the
  fight happens in one place. A path that would need to cross an enemy tile is refused when the order is given, with a
  reason. That is a temporary limit, named in Q5.
- **Ownership changing mid-march is a halt.** On every hop the march checks the next hex: if it is no longer the mover's
  own and is not the final destination, the march stops on the hex it holds, reports `halted`, and its men stay there as
  a normal stack. At the destination the classification is today's: an enemy tile is fought, an own tile is joined, an
  unowned tile halts the march.
- **Terrain and supply do not change march speed in this stage.** They change the fight, through `combat.mjs`'s factors.
  Slowing a march by terrain is one read of `terrainFactor` in the clock and it is a balance change, so it is named here
  and not built.
- **No redirection in flight.** A new order is a new march from the hex the force holds; the force can be **cancelled**
  at any tick, and its men stop where they reached. One march, one departure, one arrival or one halt, so the log stays
  unambiguous.
- **Files:** `src/core/march.mjs` (new), `src/core/dials.mjs` (new), `src/core/simulation.mjs`, `src/core/army.mjs`,
  `src/core/commands.mjs`, `src/ui/snapshot.mjs`. **The pace** is 17 ticks a hex from D-007 at his 72-column density and
  the cap is his 1 from
  2026-12-09; both are read from `dials.mjs`, and he judges the pace after watching a force march at several distances
  while another force defends.

### Q5. How opposing forces interact when they meet

- A march arriving at an enemy tile fights the men holding it through today's `resolveFight`.
- **Two arrivals on one tile in one tick**: the earlier `arriveTick` resolves first, then the later meets whatever
  survived. That is the meeting rule, it is one comparison, and it is testable.
- The front is the ownership border, which already exists and is drawn. Terrain, fortification and supply decide the
  fight as they do today.
- **Interception is an explicit temporary limit of this arc, not a finished combat system.** Two forces that pass each
  other do not fight, and a force cannot be caught on the way. It needs path-crossing maths, a rule for who is in front
  when three marches meet, and it changes the fight's inputs; it is its own task with its own cost, and this document
  does not guess that cost.

### Q6. How speed exploits and tampering with the maths are prevented

**In single player, a player who tampers with the maths cheats only himself.** There is no score to protect and no
opponent to deceive. The weight goes on what the engine already has and what any future authoritative version would
need: a deterministic simulation (D-003), a seeded RNG (`src/core/rng.mjs`), and a replayable command log
(`src/core/commandlog.mjs`) that now carries a tick stamp per command.

The exploits real time could create, and the answers:

1. **Banking a count** - killed by resolving the share at execution (2.2).
2. **Arriving in the past** - refused by `validateCommand`, which knows the current tick.
3. **Settling twice** - the settlement is keyed to the clock in the state, once per settlement.
4. **Redirecting a march to dodge a defence** - a march cannot be redirected, only cancelled (Q4).
5. **Pausing to think** - closed by construction: the play screen has no time control of any kind, so there is no pause
   to press and no such state for a log line to carry. When the page is not visible the clock does not advance, because
   the loop is driven by the page's own frames; that is what happens when a phone takes a call, not a cheat surface.

### Q7. How the game stays performant on a phone

The measurements say the simulation is not the problem and the drawing is.

- **The simulation**: 64.4 µs per command applied at 432 cells and **about 150 µs at 3,888**, which is the number his
  condition one is about: a step with no orders costs 3.2 ms there, and the cycle's 792 claims cost 124.85 ms (2.6,
  D-011). The target and the way it comes down are in 2.6, and the phone run that checks it is stage 4's.
- **The drawing**: one full redraw is **201,333 bytes and 24.96 ms** at 393x852. Ten a second would be 250 ms of work
  every second on one core, which is not a phone budget. So the page draws only what changed: the map layer when
  ownership or a march changes, the HUD once a second, and the drawn state built once per change rather than once per
  frame.
- **The budget the plan sets**: 10 ticks a second of simulation, at most **4 map redraws a second** (about 100 ms of work a
  second), one HUD redraw a second. None of these is a control the player gets: they are constants in the page, not
  settings, so nothing here reintroduces a speed control by the back door.
- **The AI's decision is not on the render thread** (2.5, D-009): the frame draws, the worker decides, and the orders
  land on a later step. A worst case of 4,834 ms at 4,000 cells is survivable as a late order set and is a five-second
  freeze on the render thread, which is the whole reason for the worker.
- **The fallback if that is still too slow on his phone**: draw the ownership layer as one path per nation instead of
  one per tile, which is where the 201 KB comes from. It changes `render/scene.mjs` and is not in this plan's count.
- **What decides it is his phone**, and that is stage 6, with its own tests and its own rollback.

## 5. What the owner will see: the demonstration (A3)

```
node agents/muse/evidence/t021-share-and-clock.mjs
google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=2 --window-size=393,852 \
  --screenshot=/tmp/t021-render/state-393.png /tmp/t021-render/state-393.html
```

The script plays the harness's own match on today's engine, measures the three rules on it, and draws the state the page
would draw at 393x852, the phone the owner tests on. It writes `/tmp/t021-render/report.json` and
`/tmp/t021-render/state-393.html` and prints the same report. Today's committed run:

- **The share table** above, from 1190 stack observations: at 25%, 591 of them would send nothing without the floor of
  one.
- **The clock**: 372.08 gold a step, 12.40 a second, and 21.1 gold (4.3%) lost over a match if the remainder is dropped.
- **The drawing**: 201,333 bytes, 24.96 ms, 77 text elements, p1's 83 men in 20 stacks - none of them drawn on the map,
  which is the third rule's visible cost.

These are the 432-cell run. At his density of 72x54 the same match draws at the step limit with ground p1 3,626 / p2 3
over 40 steps and takes 61.4 s on this box, so the demonstration is re-taken at the switch in stage 4 and these numbers are
the reference it is compared against.

`evidence/t021-demonstration.out.txt` in this task's directory carries the run's output, and
`evidence/t021-criteria.out.txt` the re-baselined list.

## 6. What we keep, and what we do not copy

**Keep**, because they are ours and the owner's addition: expansion with a distance, terrain and resource cost;
ownership; supply; land combat; buildings; the economy; an AI nation; recruit and move with speed and range; the step
engine with a command log. The gap was never that these systems do not exist; it is their feel.

**Do not copy, deliberately:**

- **The grid.** Hex stays, for the reasons in the direction document, and it is the owner's to reopen if the movement
  tests turn up a fundamental problem.
- **Interception**, in this arc (Q5), because it needs maths nobody has costed yet.
- **A server**, today (section 9), because the game is single player and D-006 keeps the page opening from a file
  manager.
- **Time controls on the play screen**, because the owner ruled the game runs on its own.
- **Terrain slowing a march**, in this arc, because it is a balance change he has not seen yet.

## 7. The stages, how each is tested, and the rollback

| stage | what lands | how it is tested |
| --- | --- | --- |
| 1 | the clock, `advance`, `step()` as one step, commands carrying `at`, `dials.mjs` with every dial present and the density still at 24x18, and `match.mjs` reading the density from it | the whole suite unchanged and the gate still about 34 s; a step still advances the tick by one; a settlement still happens once per step, so stage 1 is provably behaviour-identical; the guard test fails if any of the eleven dial names is declared outside `dials.mjs` |
| 2 | the per-second rate with its remainder, the muster and the spill, the cap at one with the area alternative behind its dial | the whole-match economy comparison against today's run, not a final-gold check: the measured net per step and per second, the lost-remainder figure, and a treasury that is never negative; the three-tile test of 2.3, which passes under `'area'` and fails under `'per-tile'` |
| 3 | the share in the command, the log line, the floor of one | the share table reproduced from a fixture, the log round-trip with a share and a tick stamp, and a refusal for a line carrying both |
| 4 | the page's loop, the decision in a worker with a tested fallback, no time controls, the decision cadence, the step's per-order payment (D-011), and **the switch to 72x54** with the two test setups and the demonstration re-taken | the page plays a match from `demo/index.html` with no control that stops the clock; the AI still reaches an ending; the worker path and the fallback path each return the same orders as `decide` for the same state and seed; the worst-case decision, the longest frame gap while one runs, and the step's three numbers of 2.6, all measured on his phone with the machine named; the two match test files pass on their own 24x18 setup and the gate stays under a minute; the cached `expansionCost` equals the uncached value for every claim of a cycle |
| 5 | the march: path, hops, halt, cancel, and the pace dial at 17 ticks a hex, at his density | a two-hop march on the middle tile at the halfway tick; a halt when ownership changes under it; a cancel; the pace watched at several distances while another force defends. **Then the gate his fifth point sets: a screen recording of infantry crossing the map on his Realme 10, sent to him. Nothing past this stage proceeds without that video.** |
| 6 | the drawing budget and the redraw rules | the measured redraw budget on his phone, with the one-path-per-nation fallback if it does not hold |

**The rollback**, per stage and for the arc: stage 1's `step()` keeps the old entry point, so a revert is a revert of the
clock; no save format changes, and nothing persisted needs migrating. The irreversible part is the command log's shape -
a log written after the share lands is not readable by the engine before it - and that is named in section 11 rather
than discovered later.

## 8. The risk, and the phone estimate

- **The risk that matters** is that real time changes the feel of the economy in a way the numbers do not show: a player
  watching income tick may spend differently from one who reads a per-turn number. That is why stage 2 is tested as a
  whole-match comparison and why the owner sees a march before any of it is called done.
- **The second risk** is the drawing, not the simulation: 24.96 ms a redraw is 40 redraws a second of headroom at best,
  and a phone is slower than this box. The redraw budget in Q7 is the answer, and stage 6 is where it is measured on his
  device rather than assumed.
- **The third risk, and the one his fourth point names**: the decision in a running match is seconds, not milliseconds -
  4,834 ms worst case at 4,000 cells on Node v22.23.5, 1 vCPU, measured on 2026-12-10, with 16,600 ms at the third cycle of
  a longer run - because the AI's own orders grow the nation it is deciding for. On the render thread that is a
  five-second freeze; in a worker it is a late order set. The rule this plan holds itself to is **the worst decision on a
  named machine**, never the median and never a figure carried across from another box.
- **The fourth risk, and his condition one**: at 3,888 cells the step's fixed cost is 3.2 ms but a cycle of 792 orders
  costs 124.85 ms, because each claim pays `expansionCost` again (2.6, D-011). That is over the 100 ms tick before the
  drawing is counted, so the step is a stage 4 item with a target and a phone measurement rather than an assumption, and
  the drawing at 70 ms on this box is the second half of the same squeeze.
- **The estimate**: 10 ticks a second of simulation at 0.16 AI orders a tick and 64.4 µs a command is under a
  millisecond a tick of engine work; the page's cost is the drawing, which is bounded by the redraw budget. Nothing in
  the plan is called playable on a phone before stage 6 measures it.

## 9. What runs locally today, and what a server would add

Today everything runs in the page, from a file manager, with no server (D-006): the simulation, the AI, the clock and
the drawing. A server would add one thing the owner asked for - authoritative maths for a future multiplayer - and it
would cost the property D-006 protects: the page that opens with no server at all.

**This is an open decision, with both sides named, and this plan does not resolve it.** Main's position, recorded: today
the game is single player against the AI, so there is nothing to build now, and the server decision is the owner's when
multiplayer is actually on the table. Nothing in the six stages depends on the answer; what a future server would need is
already being built, because the simulation is deterministic, the RNG is seeded and the command log is replayable.

## 10. His four questions

- **Are the calculations sane?** They are measured on today's engine: 12.40 gold a second from 372.08 a step, a
  remainder that keeps 4.3% of the income that flooring would lose, 0.5 men a second raised at 150 tiles against gold
  that pays for far more, and a share table that shows exactly how often a share would send nothing without the floor.
- **Is the movement actually implementable?** It is a breadth-first search over the mover's own tiles bounded by the
  unit's speed, one hop per `MARCH_TICKS_PER_HEX` ticks - 300 today, 17 under his two-minute target at 72 columns - with a halt rule and
  a cancel. Nothing in it needs the hex modules to change, and the pace is one constant, which is what his first point
  asked for.
- **Will it really give the feel of the two games?** The three rules are the three the owner named, each placed, and
  the demonstration shows their cost in play rather than in a table. Whether it feels right is his judgement when he
  watches a march on his phone, which is the video gate at the end of stage 5.
- **Are there decisions that would force a rebuild later?** Yes, and they are named in section 11 rather than left to be
  discovered.

## 11. The irreversible choices, named

1. **The command log's shape.** A log line gains a tick stamp and a share in place of a count; a log written after this
   change cannot be read by the engine before it. Nothing persisted needs migrating, and the log is a development and
   replay artifact, not a save.
2. **The clock's granularity.** `TICKS_PER_SECOND = 10` and `TICKS_PER_STEP = 300` are introduced by this plan in
   `dials.mjs`; neither name exists in the tree today, and the 30 seconds a step they encode is T-008's D-005, a
   documented convention with no constant behind it. Moving them later re-baselines every rate and every march time at
   once. They are chosen so that a step stays 30 seconds and no balance number moves today.
3. **The share's floor of one.** It changes what a press does at small stacks; removing it later would change what the
   player sees without changing any number in the code.
4. **`step()` staying the entry point.** It is what makes the arc reversible, and it constrains the clock to remain a
   function of the state rather than of the wall.

What is **not** on that list, deliberately: the march pace, the growth rate and the cap. They are constants in
`src/core/dials.mjs` precisely so that moving one is a one-line change he can ask for at any time, and the tests that read
them are written to move with them rather than to pin them. The density is a dial in the same module and it is not on that
list either, but it is not the same kind of change: moving it changes what the map costs - a 40-step match is 1,237 ms at
24x18 and 61,385 ms at 3,888, and one decision at 3,888 is seconds - so it moves in the commit that pays for it (D-012),
and the two match tests hold their own 24x18 setup so that a future density change does not re-baseline assertions about
the AI and the ending.

## 12. Acceptance mapping

| criterion | where it is answered |
| --- | --- |
| A1 the three rules, each placed, with modules, call sites and re-baselined criteria | 2.1, 2.2, 2.3, and the criteria named in each |
| A2 the cost, counted, with the command that produces each number | 3 |
| A3 a demonstration on today's engine | 5, with the run's output in `evidence/` |
| A4 no `src/` or `tests/` change; nothing past the plan without Main's word | the whole document; section 0 states it, and this round's commit touches no source |
| A5 the seven questions, in his order, each with its counted cost | 4, Q1 to Q7 |

## 13. What approval means, and what is already in the record

The plan used to ask for two things: Main's word in the record, and the owner's sight of the cost. **Both are now in the
record.** The owner authorised T-021 on 2026-12-10 and set its mandate in six points, recorded at the top of this
document; the escalation's human decision carries the same words; and Main relayed it as his. So this round asks for the
reviewer's reading of the rewritten plan, and no `src/` file moves in it.

What he added on 2026-12-10 is in the plan as well: his density of 72x54 as a dial, his condition that the step itself
comes down with a target his phone measures, and his condition that the decision runs once every few seconds, in a
worker, nation by nation, not on every tick (2.6, D-010, D-011, D-009).

The gate that is still ahead is his: **the video of a march on his Realme 10 at the end of stage 5, which is the end of
the march phase.** Nothing past that
stage is built, called good, or reported as released before he has seen it. And `main` stays at `7dbc2638`: every commit
of this task lands on `loop/main` through the loop, and nothing is merged to `main` (his sixth point).

## Files

Every path this plan would write, all inside the architect's write scope:

- `src/core/dials.mjs` (new) - the one place the density, the march pace, the growth rate, the cap and the decision
  cadence live
- `src/core/clock.mjs` (new) - the tick, the settlement window, march arrivals
- `src/core/march.mjs` (new) - the path, the hops, the halt, the cancel
- `src/core/ai-request.mjs` (new) - the decision's message, pure and cloneable
- `src/core/ai-worker.mjs` (new) - the worker's entry
- `src/ui/ai-offthread.mjs` (new) - the page's worker, its fallback, and which one ran
- `src/core/simulation.mjs`, `src/core/economy.mjs`, `src/core/army.mjs`, `src/core/commands.mjs`,
  `src/core/commandlog.mjs`, `src/core/match.mjs`, `src/core/ai.mjs`, `src/core/expansion.mjs`, `src/core/ownership.mjs`
- `src/ui/screen.mjs`, `src/ui/snapshot.mjs`
- `demo/build.mjs`, `demo/index.html` (generated)
- `tests/unit/` and `tests/property/` - the tests named in each stage
- `loop/tasks/T-021-the-feel-of-the-two-games/plan.md` (this file)
- `loop/tasks/T-021-the-feel-of-the-two-games/decisions/D-006-the-three-dials-in-one-module.md`,
  `loop/tasks/T-021-the-feel-of-the-two-games/decisions/D-007-the-march-pace-is-fifty-ticks-a-hex.md` (the name is the
  first version's 50; the decision reads 17),
  `loop/tasks/T-021-the-feel-of-the-two-games/decisions/D-008-the-cap-is-per-tile-with-an-area-alternative-behind-a-dial.md`,
  `loop/tasks/T-021-the-feel-of-the-two-games/decisions/D-009-the-decision-runs-in-a-worker-with-a-tested-fallback.md`,
  `loop/tasks/T-021-the-feel-of-the-two-games/decisions/D-010-the-density-is-a-dial.md`,
  `loop/tasks/T-021-the-feel-of-the-two-games/decisions/D-011-the-step-pays-per-order-and-its-target-is-on-his-phone.md`,
  `loop/tasks/T-021-the-feel-of-the-two-games/decisions/D-012-the-density-lands-with-the-worker-and-the-tests-do-not-follow-it.md`
- `loop/tasks/T-021-the-feel-of-the-two-games/evidence/` - the runs behind every number above

Everything in this list is inside the architect's write scope, and the submit checks it against the list. What this plan
deliberately does not write, in words rather than paths because each is a protected place: the design documents (already
carrying his cap on the integration branch at `e1287d1`), the adversarial test suite, the loop's own state, and the
orchestrator itself. Each of those is a separate round with its own owner.
