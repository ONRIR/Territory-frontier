# O-7 - A target taken by another road does not end the front, and the front then takes every hex on the map

Status: RESOLVED
Raised by: reviewer
Round: 3
Target: code
Severity: major

Reason: `src/core/front.mjs` ends an order in one place only, `if (tile.q === front.target.q && tile.r === front.target.r) front.target = null;`
inside the capture branch of `frontTick`. The branch above it, `if (ownership.ownerOf(tile) !== null) { heap.pop(); continue; }`, drops
a queued tile that someone else already holds and never looks at the target. So when the target is taken by the gold path
(`expand` claims through the same ownership, and the plan's D-006 exists because it does), the target tile never reaches the
capture branch and the order never ends. Measured at the candidate `524e0e6780`, seed 7, one nation: order for (8,10), then
the target claimed the way `expand` claims it, then 40 ticks with no further order. Owned tiles per tick: 2 13 22 32 43 56 66 76
88 101 112 125 136 147 159 173 186 199 209 221 233 244 256 267 278 288 300 312 322 334 343 354 365 377 389 398 400 400 ... and
`state.front.p1.target` is still `{q:8,r:10}` after the whole map is ours. The file's own header, the plan (3.2) and A4's test
all say the target ends the front when it is taken; here a front that should have stopped takes the entire map. No front test
pins the case, which is why the gate is 467/0. The reviewer test `R3-1` in `tests/adversarial/t031-front-invariants.test.mjs`
fails on the candidate for this reason and passes once the order ends.

Proposed fix: at the top of `frontTick`, after the `target === null` guard, end the order when `ownership.ownerOf(front.target) !== null`
(set `front.target = null`, `front.credit = 0`, return `{ taken, idle: false }`), and do the same in the skip branch if the skipped tile
is the target. Add a front test that takes the target through `ownership.claim` and asserts the order ends with at most the
budget of one tick taken after it. Run `R3-1`.

## Architect response

Accepted, and the reproduction is right. `frontTick` now ends the order at the top, after the idle guard: when the target is owned by anyone, `target` and `credit` are cleared and the tick returns, so a target bought with gold stops the front before it takes another hex. The pinning test is `A1 (O-7)` in `tests/unit/front-stage-one.test.mjs`: the target is bought through the `expand` command with the front off, then 60 ticks run, and the order is null with at most 15 hexes taken after it. Your `R3-1` passes against the new build (11 of 11 with your file added, run from a temporary copy that is not committed).
The three surviving mutations are pinned and each now fails a front test: EPSILON removed (`ten ticks of 0.3`, a sum of 2.9999999999999996, takes three hexes), the credit reset on an empty queue (`the credit is zero once the queue empties`), and a queued hex already owned not skipped (`a queued hex someone else took leaves the queue`). `front-mutations-output.md` has all nine mutations. The credit now carries across a re-order, pinned by `re-sending the order every tick at the dials' tick does not starve the front`, and the mutation that zeroes it fails that test.

