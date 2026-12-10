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

Both were measured on the architect's box on 2026-12-10, each by a script committed with its output, as the owner's rule
requires. Neither is an average standing in for a worst case.

**A tick costs little today, so the front can live inside it.** `loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs`, 300 single ticks at the
current density (432 map tiles, seed 7):

| run | p50 | p95 | worst |
| --- | --- | --- | --- |
| no commands | 0.001 ms | 0.004 ms | 1.279 ms |
| the AI's own orders, both nations | 1.310 ms | 4.615 ms | 10.389 ms |

**The queue's shape is not the bottleneck, so priority is not quantised.** `loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs`, N pushes and N
pops of the same deterministic priority sequence, median and worst over 20 rounds:

| entries | binary heap over typed arrays | objects pushed and re-sorted |
| --- | --- | --- |
| 432 (today's map) | 0.034 ms p50, 1.012 ms worst, 0.039 us per operation | 1.108 ms p50, 2.729 ms worst, 1.283 us per operation |
| 3,888 (stage 6's direction) | 0.223 ms p50, 0.266 ms worst, 0.029 us per operation | not run: n^2 log n over 20 rounds |

A whole map's worth of pushes and pops costs 0.034 ms against a tick's 1.310 ms p50, so a front drained by a budget of a
few hexes a tick adds microseconds. Quantising the priority would be a change made because a queue might be slow, which is
the fault the owner named; the measurement says it is not, so **no quantisation in this stage** (D-004).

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

A hex joins the queue when it is unowned land and it shares a border with a tile the front's nation owns. When a hex is
captured, **its** neighbours join, and no other tile is rescanned: the border is discovered incrementally, not by walking
the map.

### 3.3 The budget

`FRONT_BUDGET_PER_TICK` is a float in hex units. A plain hex costs `FRONT_HEX_COST * terrainCost`, and the tick drains the
queue while the budget covers the next hex. A budget smaller than the cheapest hex means one hex every few ticks; a budget
of several hexes means a tick takes several. This is his "cheap tile is ~10 tiles in a tick" shape with a constant that is
ours.

**The starting value, stated as a hypothesis and not as a measurement:** `FRONT_HEX_COST = 1` and
`FRONT_BUDGET_PER_TICK = 0.05`, which is one plain hex every 20 ticks, two seconds at the dials' ten ticks a second. The
whole 432-tile map then takes about 14 minutes of ticks, which is the order of a match in the games he is measuring
against. **No video has been recorded for this number**; it is where stage 1 starts and what stage 2 calibrates.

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
in section 2 is why that is affordable: the front adds microseconds to a tick whose p95 is 4.6 ms with the AI's own
orders in it, and the drawing - 70 ms at 3,888 hexes on his server measurement - is the budget that is actually tight, in
stage 3.

### 3.6 The force cap's curve

Stage 1 **states the setting and does not calibrate it**. `FRONT_CAP_CURVE = 'area^0.6'` and
`FRONT_CAP_COEFFICIENT` exist as dials, documented as a ceiling that grows slower than area, and the code that would read
them is stage 2's. The `'area'` mode T-029 built is the **linear baseline this curve has to beat**: under it
`garrisonLimits` gives `perTile: 3` and `total: ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` with that dial at 1, so its
ceiling is one man per owned tile. Nothing in this plan, this stage's code or its comments presents that baseline as the
curve (A9).

## 4. Decisions

Each is a file under `decisions/`, because a reviewer could dispute it:

- `D-001-the-front-is-state-derived-from-the-log.md` - the front's target, ratio, queue and budget are derived from
  `(seed, log, tick)`, so none of them is in the byte form, and a replay proves it.
- `D-002-the-queue-is-a-binary-heap-over-typed-arrays.md` - the shape, the stable tile index, the total order, and why no
  object per entry.
- `D-003-the-budget-is-in-hex-units-and-runs-inside-the-tick.md` - the unit, the starting constant as a hypothesis, and
  the placement inside the tick loop with the measurement behind it.
- `D-004-priority-is-not-quantised-until-the-heap-measures-slow.md` - the measurement, and the rule that says what would
  change it.
- `D-005-a-hex-costs-men-not-its-whole-defence.md` - the loss function, the defender's share, and the stall.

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
- `src/core/dials.mjs` - `FRONT_BUDGET_PER_TICK`, `FRONT_HEX_COST`, `FRONT_LOSS_SHARE`, `NEIGHBOUR_WEIGHT`,
  `FRONT_TERRAIN_COST`, `FRONT_CAP_CURVE`, `FRONT_CAP_COEFFICIENT`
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
| A5 | this plan, sections 2 and 3.5 | the budget and the placement, with the scripts, their outputs, the box and the date |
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

- **The budget constant is a hypothesis and the whole feel of the front depends on it.** It is stated as a hypothesis, its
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
