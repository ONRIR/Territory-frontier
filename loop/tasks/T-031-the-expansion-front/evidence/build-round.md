# T-031 build round - what was built, what was measured, what is not claimed

Device for every figure below: hostname `modal`, linux 7.3.4, node v22.23.5, 1 vCPU AMD EPYC 9655, 2.09 GB, 2026-12-10. This is
not his phone and not his server, and no figure here is a drawing figure.

## What changed
- `src/core/front.mjs` (new): heap over typed arrays, the priority, the budget, `frontLoss`, `setAttack`, `frontTick`.
- `src/core/commands.mjs`: the `attack` type (`playerId,ratio,target,type`, 4 tokens, ratio 25/50/75/100).
- `src/core/simulation.mjs`: `state.front`, the `attack` case, `frontTick` in the tick loop after the commands and beside the muster,
  a `front` flag on `advance` and `step`, and `fronts` in the return.
- `src/core/dials.mjs`: five dials, `FRONT_HEXES_PER_GAME_SECOND`, `FRONT_HEX_COST`, `FRONT_LOSS_SHARE`, `NEIGHBOUR_WEIGHT`,
  `FRONT_TERRAIN_COST`. No cap dial (O-2).
- `demo/build.mjs` and the regenerated `demo/index.html`: the module is in the page.
- Six new test files, `tests/unit/front-*.test.mjs`.

## Two existing tests were edited, and the plan's Files list did not name them
- `tests/unit/commands.test.mjs`: the "seven types" guard now lists eight (`attack` appended), and the round-trip test carries
  an attack. The guard exists to be moved by a new type.
- `tests/unit/dials-one-home.test.mjs`: the dial list names the five new dials (eleven to sixteen), and `FRONT_TERRAIN_COST`,
  a frozen table of numbers, is allowed where every other dial is a single value.

## Measurements (scripts and outputs in this folder)
- `front-build-probe.mjs`: the front on, an order re-issued every tick, today's 15 hexes a tick: p95 median 0.5541 ms
  (values 1.1074, 0.5733, 0.5272, 0.5541, 0.5533), worst 2.6427 to 5.5959 ms. Front off, same orders: p95 median 0.0013 ms,
  worst 0.1735 to 2.5055 ms. No orders: p95 median 0.0003 ms, worst 0.0487 to 0.3856 ms. This is the whole front's work, 15
  captures a tick, and not the hook alone.
- `front-hook-probe.mjs` (O-4): the `ownership.version()` border walk on its own at 400 owned tiles: p95 median 0.2824 ms with
  an empty queue and 0.2674 ms with a full one. 10% of the plan's tick p95 (2.927 ms) is 0.2927 ms, so the hook is under the
  line the ruling set, by a small margin (9.1% to 9.6%). Its worst walks ranged up to 5.273 ms across runs. At 200 owned tiles
  the p95 is 0.176 / 0.1469 ms, and at 50 it is 0.0378 / 0.025 ms. The hook stays; the fallback of turning `expand` off is not
  taken.
- `front-mutations.py`: nine rules removed or inverted, each caught by the front tests. Round 3's three survivors (EPSILON in the
  budget compare, the credit reset when the queue empties, skipping a queued hex already owned) are now pinned, with the O-7
  check and the credit carried across a re-order. Output: `front-mutations-output.md`.

## What is not claimed
- `FRONT_HEXES_PER_GAME_SECOND = 0.5` is a hypothesis with no video behind it. Stage 2 calibrates it.
- The priority's coefficients are untried.
- A6 has no number: there is no phone recording and no phone measurement. Stage 1 is ready-and-waiting on his video.
- The target ends the front when it is taken; it does not steer the queue. What the target should steer is stage 2's.
- With `ratio <= 1` and a hex cost of at least 1, the plan's `attacker = ceil(defence * cost * share / ratio)` is never below
  `defence`, so `defender = min(defence, attacker)` always equals the defence: a captured hex empties its defenders. The plan's
  formula is built as written; whether a defender should survive a hex is the stage 2 question, and the test pins today's rule.
- The existing `'area'` cap mode is the linear baseline and is not item 4 of his section 10 (A9).

## Licence
No file in the diff reads like a translation of OpenFront's source. `src/core/front.mjs` was written from the plan and section 9
of his review; the heap is a textbook binary heap and the hash is a generic integer mix.

## Round 4 (O-7)
- `frontTick` ends an order whose target is ours by any road, so a target bought with gold no longer lets the front run on.
- `setAttack` no longer zeroes the credit, so an order re-sent every tick at the dials' 0.1 s tick does not starve the front. An idle front's credit is already 0, so no burst is bought. This was the reviewer's note and it was two lines and testable.
- New tests are added to `tests/unit/front-budget.test.mjs`, `tests/unit/front-heap.test.mjs` and `tests/unit/front-stage-one.test.mjs`. The reviewer's `R3-1` passes (11 of 11 with its file added).

## Round 5: the front probe page (A6)
- `demo/front.html` (built by `demo/build.mjs`, 309 KB, one file, offline) runs one nation's front on a timer and prints the
  SIMULATION time (the engine's `advance` only) and the DRAWING time (svg built, set into the page, layout forced, paint not
  counted) as separate blocks, each as p95 and worst for the first and the last stretch of the run, with hexes a second.
  `?size=3888` builds the 72x54 map; `?every=N` sets the tick in ms (default 1000).
- Checked in headless desktop Chrome on `modal` only (`front-page-check-output.md`), not on a phone.
- Found on the way: `core/attrition.mjs` was missing from the first page's module list, so any step run inside `demo/index.html`
  (a press) fails with `attritionFor is not defined`. `demo/index.html` is untouched (A8); the new page's list adds the module.

## Round 6: the 3,888 page he can open (O-9)
- `demo/front-3888.html` (309,497 bytes, sha256 `65022aaa5e3dd0c162407041aa8d3a5b1deec91aea9951178b0ce062973ee038`) is
  `demo/build.mjs`'s own output beside the other two pages: the front probe with the 72x54 map chosen, so a file manager tap gives
  the density A6 names without an address bar. It differs from `demo/front.html` by one argument, `search: '?size=3888'`.
- `demo/front.html` is unchanged byte for byte (sha256 `ddce4c5d...`), and a test asserts it.
- Opened with no query in headless desktop Chrome on `modal`, 2026-12-10: `FRONT 72x54 3888 hexes`, 51 of 3,631 land hexes after
  4.7 s at the default tick. Not a phone figure.
