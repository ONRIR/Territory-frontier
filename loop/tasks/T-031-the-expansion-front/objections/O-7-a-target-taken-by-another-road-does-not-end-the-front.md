# O-7 - A target taken by another road does not end the front, and the front then takes every hex on the map

Status: OPEN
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
