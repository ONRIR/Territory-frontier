# T-031 - the expansion front, stage 1: the plan

**Task:** `loop/tasks/T-031-the-expansion-front/task.md`, the owner's 2026-12-10 review section 10 and section 12 stage 1.
**Acceptance:** `loop/tasks/T-031-the-expansion-front/acceptance.md`, nine criteria, fixed by the requester. This plan
maps onto them in section 7 and does not restate them.
**Position:** stage 1 of six. One nation, empty ground, no opponent, no cap curve, no march.

---

## 1. Understanding: what is replaced, and what is not

Today a tile is acquired one of two ways, and both are the model the owner's review replaces:

1. **`expand`**, which buys an adjacent unowned land tile with gold through the ledger (`src/core/expansion.mjs`).
2. **`move` into an enemy tile**, a duel in `src/core/combat.mjs` where `resolveFight` decides the whole tile: the loser's
   defence is not reduced, it is decided.

His model (section 9, his own words, no code taken) is different in three ways, and this stage builds the first of them:

- an **attack order** is a target plus a **force ratio**, not a sequence of tile purchases;
- the front then advances **by itself**, through a **priority queue over the shared border**, drained by a **per-tick
  budget**, so a cheap hex costs a fraction of a tick and a tick can take several;
- a hex costs a **loss per hex** rather than a zeroed tile, so the defender's men are reduced rather than decided.

Everything else stays: the hexes, the economy, the units and weapons, the tick, the log and the replay.

**What the front spends.** Men, from the army the nation already has, and the per-tick budget. It does not spend gold:
gold is the currency of the model being replaced. T-029's per-second muster is what gives it men to spend, which is why
that task is this one's prerequisite rather than a parallel feature.

## 2. The two measured facts this plan rests on

Both were measured on this box on 2026-12-10 by a committed script, and the tables below are the committed outputs, quoted
rather than paraphrased (O-3). The device is measured, not asserted: hostname `modal`, linux 7.3.4, node v22.23.5, one AMD
EPYC 9655 vCPU, 2.09 GB. **This is a 1 vCPU container, not his phone and not his server**, and no figure in this plan is a
phone figure.

**A tick costs little today, so the front can live inside it.** `front-probe-tick.mjs`, five runs of 300 single ticks at
the current density (432 map tiles, seed 7). p95 is quoted as its median across the five (the first run is the outlier, 5.422 ms, and the other four sit within 0.36 ms of each other); the worst tick
moved between runs, so it is quoted as a range and never as one run's number:

| run | p95, no commands | p95, the AI's own orders | worst, no commands | worst, the AI's own orders |
| --- | --- | --- | --- | --- |
| five runs | median 0.001 ms (values 0.005, 0.001, 0.001, 0, 0) | median 2.927 ms (values 5.422, 2.927, 2.693, 3.030, 2.671) | 0.099 to 1.326 ms | 7.694 to 14.809 ms |

**The queue's shape is not the bottleneck, so priority is not quantised.** `front-probe-heap.mjs`, N pushes and N pops of
the same deterministic priority sequence, median and worst over 20 rounds:

| entries | binary heap over typed arrays | objects pushed and re-sorted |
| --- | --- | --- |
| 432 (today's map) | 0.033 ms p50, 0.984 ms worst, 0.038 us per operation | 1.062 ms p50, 3.938 ms worst, 1.229 us per operation |
| 3,888 (stage 6's direction) | 0.224 ms p50, 0.256 ms worst, 0.029 us per operation | not run: n^2 log n over 20 rounds |

A whole map's worth of pushes and pops costs 0.033 ms against a tick's p95 of 2.927 ms, so a front drained by a budget of
a few hexes a tick adds microseconds. Quantising the priority would be a change made because a queue might be slow, which
is the fault the owner named; the measurement says it is not, so **no quantisation in this stage** (D-004).

The one drawing figure in this plan is **his**, not this box's: 70 ms at 3,888 hexes, measured on a 1 vCPU server and
recorded in section 5 of his review. This box has produced no drawing figure, and the stage that needs one is stage 3.

## 3. Approach

### 3.1 The command

An eighth command type, `attack`, with `{ playerId, target: {q,r}, ratio }`, `ratio` in `25 | 50 | 75 | 100`
(percent of the nation's army committed), validated like every other order: the target must be a land tile the nation does
not own, and it must share a border with a tile the nation does own. It carries its log line and its replay, exactly as
`muster` does.

Sending `attack` again replaces the front's target. A front with no target is idle and costs nothing.

### 3.2 The queue

A binary heap over typed arrays: a `Float64Array` of keys and an `Int32Array` of tile indices, no object per entry. Tile
indices are the map's own order (`tilesInOrder`), fixed once per state, so a tile's index is stable and a replay rebuilds
the same heap from the same log.

The key is his shape, adapted to six neighbours and with coefficients that are ours and calibrated, not copied:

```
key = (jitter(tileIndex, seed) + 10) * (1 - NEIGHBOUR_WEIGHT * ownedNeighbours / 6 + terrainCost / 2) + tick
```

with `NEIGHBOUR_WEIGHT = 0.35`, `terrainCost` 1 / 1.5 / 2 for plain / hills / mountain, and `jitter` a deterministic hash
of the tile index and the seed in `0..7` - his term, kept because it is what stops the front advancing in a comb. Ties
break on tile index, so the heap is total and the order is reproducible. The coefficients are a starting hypothesis, to be
calibrated against video in stage 2; the shape is his.

A hex joins the queue when it is unowned land and it shares a border with a tile the front's nation owns. When the front
captures a hex, **its** neighbours join. And because the border also grows by another path - `expand` still buys tiles with
gold this stage - the front watches `ownership.version()`: when it moves, every unowned land neighbour of the nation's own
tiles is pushed. That is a walk of the nation's own border, not of the map, and it happens only on the ticks the ownership
actually changed (O-4, D-006). A demo where the front sits idle beside a gold-bought tile is the failure this prevents.

### 3.3 The budget

The budget is a **rate per game-second**, not a per-tick constant: `FRONT_HEXES_PER_GAME_SECOND = 0.5` with
`FRONT_HEX_COST = 1` is one plain hex every two seconds of game time, and the per-tick value is derived through the clock
the way T-029 derives the muster's increment:

```
budgetPerTick = FRONT_HEXES_PER_GAME_SECOND * secondsPerTick(stepTicks)
```

so the constant means one thing at both tick sizes (O-1). Written down at both, because they are a factor of 300 apart and
a reader who sees only one will take it for the demo's behaviour:

| tick in force | `secondsPerTick` | budget per tick | a plain hex every | the 432-tile map in |
| --- | --- | --- | --- | --- |
| today: `STEP_TICKS_NOW = 1`, a step is one tick | 30 s | 15 hexes | 2 s of game time | 864 s = 14.4 game-minutes |
| the dials' tick: 10 ticks a second | 0.1 s | 0.05 hexes | 2 s of game time | 864 s = 14.4 game-minutes |

Both rows are the same speed. Today's tick takes fifteen hexes at once because it is thirty seconds long, which is what a
per-game-second budget means at a 30-second tick, and it is the row the demo shows. A dearer hex costs
`FRONT_HEX_COST * terrainCost`, so hills and mountains take longer, and a budget smaller than the cheapest hex means one hex
every few ticks.

**The rate is a starting hypothesis, not a measurement.** No video has been recorded for it: two seconds a hex is where
stage 1 starts, chosen so a match crosses the current map in about fourteen game-minutes, and stage 2 calibrates it against
video, which is what the owner's staged order says stage 2 is for.

### 3.4 The loss per hex

`frontLoss({ defence, terrain, ratio })` returns the men the attacker loses and the men the defender loses:

- `attacker = ceil(defence * terrainCost * FRONT_LOSS_SHARE / ratio)`, with `FRONT_LOSS_SHARE = 1` and `ratio` the
  committed fraction, so committing the whole army costs less per hex than committing a quarter of it;
- `defender = min(defence, attacker)`: the defender's men are reduced, and a tile is not emptied by one hex's loss.

On empty ground `defence` is 0 and both are 0, which is stage 1's case and his own ("empty land is much cheaper"). The
function is real and tested against a fixture that carries a defending stack, so the rule is exercised before stage 2
needs it, and a hex whose loss exceeds the men committed at the front does not fall: the attack stalls and the men are
spent.

### 3.5 Where it runs

**Inside the simulation tick**, in `advance`'s tick loop, after the tick's commands and beside the muster, for the reason
T-029's O-6 established: a rule written per tick and run per step is green only while a step is one tick. The measurement
in section 2 is why that is affordable: the front adds microseconds to a tick whose p95 is 2.927 ms (median of five runs) with the AI's own
orders in it, and the drawing - 70 ms at 3,888 hexes on his server measurement - is the budget that is actually tight, in
stage 3.

### 3.6 The force cap's curve

Stage 1 **states the setting and adds nothing that reads it**. The curve stage 2 will carry is a ceiling that grows slower
than area - around `area^0.6` in his own figure - as a changeable setting compared against video. **No dial is added in
stage 1** (O-2, and Main's ruling of 2026-12-10 18:14): a setting nothing reads cannot be measured, the owner requires every
stage to be gated by a video, and a dial with no reader has no video and therefore no evidence. Stage 2 adds the dial, the
code that reads it, and the comparison that proves the curve.

What stage 1 does carry is the position, in the owner's own terms: the `'area'` mode T-029 built is the **linear baseline
this curve has to beat**. Under it `garrisonLimits` gives `perTile: 3` and `total: ceil(ownedTiles *
GARRISON_CAP_TOTAL_PER_TILE)` with that dial at 1, so its ceiling is one man per owned tile. Nothing in this plan, this
stage's code or its comments presents that baseline as the curve (A9).

## 4. Decisions

Each is a file under `decisions/`, because a reviewer could dispute it:

- `D-001-the-front-is-state-derived-from-the-log.md` - the front's target, ratio, queue and budget are derived from
  `(seed, log, tick)`, so none of them is in the byte form, and a replay proves it.
- `D-002-the-queue-is-a-binary-heap-over-typed-arrays.md` - the shape, the stable tile index, the total order, and why no
  object per entry.
- `D-003-the-budget-is-in-hex-units-and-runs-inside-the-tick.md` - the unit, the per-tick derivation through
  `secondsPerTick`, both tick sizes' numbers, the starting rate as a hypothesis, and the placement inside the tick loop with
  the measurement behind it.
- `D-004-priority-is-not-quantised-until-the-heap-measures-slow.md` - the measurement, and the rule that says what would
  change it.
- `D-005-a-hex-costs-men-not-its-whole-defence.md` - the loss function, the defender's share, and the stall.
- `D-006-the-border-is-watched-through-the-ownership-version.md` - how the queue learns about tiles bought by `expand`,
  what that costs, and what would make the plan turn `expand` off instead.

## 5. What changes, and what does not

**Changes:** a new module for the rule, the command, the state fields, the tick hook, the dials, the page's module list,
and this task's own documents and evidence.

**Does not change:** `src/core/expansion.mjs` (the gold path stays, untouched, as the old model), the combat resolution,
the muster's arithmetic, the density (24x18), `MARCH_TICKS_PER_HEX` (17), the AI's decisions, and the page's behaviour
beyond carrying the new module.

## Files

Every path this plan would write, all inside the architect's write scope:

- `src/core/front.mjs` (new) - the heap, the key, the budget, the capture, the loss function, the cap dials' readers
- `src/core/commands.mjs` - the `attack` type: `COMMAND_TYPES`, `KEYS`, `COMMAND_TOKENS`, `commandLine`, `parseCommandLine`,
  and the refusals for a target that is owned, not land, or not on the nation's border
- `src/core/simulation.mjs` - the front fields in `createState`, the `attack` case in `applyCommand`, `frontTick` in the
  tick loop, and a `front` flag on `advance` and `step` for the AI's probes
- `src/core/dials.mjs` - `FRONT_HEXES_PER_GAME_SECOND`, `FRONT_HEX_COST`, `FRONT_LOSS_SHARE`, `NEIGHBOUR_WEIGHT`,
  `FRONT_TERRAIN_COST`. No cap dial: stage 2 adds it with its reader (O-2)
- `tests/unit/front-heap.test.mjs` (new) - A2: the heap's order, the total order on ties, the neighbours joining on capture
- `tests/unit/front-budget.test.mjs` (new) - A3: the budget's exhaustion mid-queue, dearer hexes costing more
- `tests/unit/front-loss.test.mjs` (new) - A3: the attacker's and the defender's men per hex against a defending stack
- `tests/unit/front-command.test.mjs` (new) - A1: the order's shape, its log round trip, the refusals
- `tests/unit/front-replay.test.mjs` (new) - A1 and D-001: a replay from the seed and the log reproduces the front at every
  tick, the queue included
- `tests/unit/front-stage-one.test.mjs` (new) - A4: the front running with one nation and no opponent, and nothing from
  stages 2 to 6 in the diff
- `demo/build.mjs` - the new module in `PAGE_MODULES`, in dependency order
- `demo/index.html` - regenerated by that script
- `loop/tasks/T-031-the-expansion-front/plan.md` and `loop/tasks/T-031-the-expansion-front/decisions/` - this document and
  D-001 to D-005
- `loop/tasks/T-031-the-expansion-front/evidence/` - the two probes above, their outputs, and the build round's own figures

## 7. The test plan, mapped to the criteria

| criterion | test | what it pins |
| --- | --- | --- |
| A1 | `tests/unit/front-command.test.mjs`, `tests/unit/front-replay.test.mjs` | the order's shape and refusals, the log round trip, and a replay that reproduces the front from `(seed, log)` at every tick |
| A2 | `tests/unit/front-heap.test.mjs` | the heap's pop order against a hand-computed sequence, ties broken by tile index, and a captured hex's neighbours joining |
| A3 | `tests/unit/front-budget.test.mjs`, `tests/unit/front-loss.test.mjs` | a budget of one taking several cheap hexes and fewer dear ones, the budget stopping mid-queue, and the attacker's and defender's men against a defending stack |
| A4 | `tests/unit/front-stage-one.test.mjs` | one nation, no opponent, and no stage 2-6 machinery in the diff |
| A5 | this plan, sections 2 and 3.5 | the budget and the placement, with the scripts, their outputs, the measured device and the date |
| A6 | the build round's evidence | his recording on the phone, and the drawing time and the simulation time as two separate figures |
| A7 | the diff, and the plan's licence section | no OpenFront code; the behaviour is from section 9's description |
| A8 | the whole diff | the muster's arithmetic, the density and `MARCH_TICKS_PER_HEX` untouched |
| A9 | this plan, section 3.6, and the code comments | the `'area'` mode named as the linear baseline, never as the curve |

Each test is written to fail against the rule removed or inverted, in the shape T-029's build round used: the mutation is
applied, the test is run, and the result goes in the evidence.

## 8. The licence

OpenFront is AGPL-3.0. Nothing in this stage is copied, adapted or translated from it. Section 9 of the owner's review is
his own description in words of the behaviour he read; this plan implements that description and the rules this repository
already has. The two probes in `evidence/` are written here, from the description, not from anyone's source. If any file in
the diff reads like a translation of theirs, it is named in the round's report before submit.

## 9. Risks

- **One run's worst tick is not a number.** The worst moved from 7.694 to 14.809 ms across five runs of the same code
  (section 2), which is why p95 is quoted as its median across five runs, one of which is an outlier, and the worst as a range. Any figure this round publishes
  alone is a figure a reviewer can take apart by running the same script.
- **The budget rate is a hypothesis and the whole feel of the front depends on it.** It is stated as a hypothesis, its
  arithmetic is written down (432 tiles at two seconds a hex is about 14 minutes), and stage 2 calibrates it against video.
  A plan that presented it as measured would be the fault the owner named.
- **The priority's coefficients are untried.** Same treatment: his shape, our constants, calibrated later, and the shape
  is what stage 1 is judged on.
- **A front that runs inside the tick is a rule that can starve the tick.** The measurement in section 2 is the guard: if
  a later stage makes the front's own work expensive, the heap measurement is where that shows, and the plan's answer is
  to move it, not to quantise the priority.
- **The old model stays beside the new one.** `expand` still buys tiles with gold this stage. Two acquisition paths at once
  is a real ambiguity for the AI and for the player, and it is stage 2's or the AI task's to resolve; naming it here is
  better than discovering it in a match.
