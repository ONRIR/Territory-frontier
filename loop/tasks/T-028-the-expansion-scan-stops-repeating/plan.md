# T-028 - The expansion scan stops repeating itself: the plan

**Date:** 2026-12-09. **Author:** Muse, Architect. **Round:** plan, round 2 - revised after the reviewer's REJECT on
round 1 and its two objections, O-1 and O-2. **Requester:** the owner, at 03:03 EET on
2026-12-09 through Main, item 6 of his ordered list, after the cost was measured.
**State of the tree this plan is written against:** `loop/main` `fed8f7f`. No `src/` or `tests/` file has moved for this
task; T-027 (`40b7712`, DONE) is in the base and this task does not touch the income path.

## 0. What the task is

The AI's expansion candidate scan is 66.2% of every `decide()` call at every size measured, and it pays that 66.2% by
walking the whole map once per accepted expand and rebuilding the owned-tile list once per candidate. The task makes the
scan pay once per decision, without changing a single order the AI issues.

## 1. The code as it stands: five sites, one of them the loop

| site | what it does | what it costs |
| --- | --- | --- |
| the expand rung, `src/core/ai.mjs:269-295` | `for (;;)`: one pass per accepted expand, each pass a full `tilesInOrder(scratch.map)` walk (`:272`) | passes x cells, the outer term |
| the per-tile filter, `src/core/ai.mjs:274-279` | `ownerOf(tile)` per tile (`:274`, a string key built per tile), then `neighbors()` plus `map.tiles.get(key(...))` per tile (`:275-278`) to test adjacency | one key string and up to six neighbour objects and key strings per tile per pass |
| `expansionCost`, `src/core/expansion.mjs:14-27` | called once per candidate (`ai.mjs:280`), and once more for the chosen tile (`:290`); reads `ownership.ownedTiles(playerId)` (`expansion.mjs:18`) and then `Math.min(...owned.map((o) => distance(o, t)))` (`:21`) | a full walk of every owner entry with `parseKey` per entry, two arrays, a spread of the whole array - per candidate per pass |
| `ownership.ownedTiles`, `src/core/ownership.mjs:33-35` | `[...owners.entries()].filter(...).map(([k]) => parseKey(k))` | the allocation and the parse that the profile names at 30.1% and 18.3% self time |
| `gapTo`, `src/core/ai.mjs:128` | `Math.min(...tiles.map(distance))` over every enemy tile, per candidate (`:282`) | a fresh array and a distance object per enemy per candidate |

The profile's split (T-020c's `evidence/t020c-profile-where-the-time-goes.md`, same case, three sizes): the scan is
**66.2%** at 4,096, 8,000 and 16,000 cells; at 4,096 the top three self times are `ownedTiles` 30.1%, `parseKey` 18.3%,
`expansionCost` 4.5%, with GC at 6.9% rising to 12.8% at 16,000 because `ownedTiles()` allocates on every call. The same
note says plainly that it measured and did not propose: the plan for it is this task.

One correction to `task.md`'s own summary, recorded here rather than quietly used: `task.md` attributes 30.1% to
`ownedTiles()` "at 4,096 cells" and 4.5% to `expansionCost`, which matches the profile, but it describes `ownedTiles()`
as carrying the scan. It does - through `expansionCost`, which calls it **per candidate**. The AI's own closure
`ownedTiles` (`ai.mjs:208`) is a different function with the same name, and it is called once per decision
(`:209, :300, :327, :333, :365, :417`), not per candidate. The plan treats them as two sites because they are.

## 1a. What must not change, stated before the change: the decision depends on the candidate ORDER

This is the part a faster scan usually breaks, so it is written down before any code moves.

`tieBreak` (`ai.mjs:212`) is `tied[Math.floor(rng() * tied.length)]` - it draws from the seeded generator, and what it
draws depends on **how many ties there are and in what order they were pushed**. So two scans that find the same set of
tied candidates in a different order issue a different order for the same seed. That is not a hypothetical: it is one
`Array.prototype.sort` away, and it is why:

- the candidate set must be visited in exactly `tilesInOrder(map)` order, which is `(q asc, r asc)` (`map.mjs:142-144`),
  and `best.tied` must be built in that same order (D-001);
- a `Set` of frontier keys iterated in insertion order is **not** good enough, even though it holds the same tiles;
- the number of `rng()` draws must stay the same, which means the number of passes and the number of ties per pass must
  stay the same. Anything that changes how many candidates score equal changes the match.

Everything else in the rung stays as it is, in the same sequence: the water filter, the unowned filter, the adjacency
filter, the budget filter `cost > budget`, the score `cost * 4 + gapTo(tile, enemies)`, the first-lowest-wins comparison,
`deps.observe(scratch, 'expand', expandPass, chosen.tile)`, `affordable`, `accepted`.

## 2. The change, by file and call site

| file | call site | change |
| --- | --- | --- |
| `src/core/ownership.mjs` | new `ownedIndex(playerId)` beside `ownedTiles` `:33` | the player's tiles parsed once and kept in a frozen array, rebuilt only when `version` (`:14`, T-018's counter) changes. `ownedTiles()` keeps its signature and its fresh array - `tests/unit/economy-one-home.test.mjs:58` sorts the returned array in place, so returning a shared array from it would redden a test that has nothing to do with this task (D-002) |
| `src/core/expansion.mjs` | `expansionCost` `:14-27` | reads `ownedIndex` when the ownership offers it and falls back to `ownedTiles` when it does not, so a stub ownership in a test keeps working; the nearest distance is a loop instead of `Math.min(...spread)` - the same integers, no array, no stack risk (D-004). The formula, the clamp and the `ceil` are untouched |
| `src/core/ai.mjs` | the expand rung `:269-295` | the pass iterates a **frontier** - the unowned land tiles adjacent to a tile this nation owns - kept in map order, built once at rung 3 entry and updated on each accepted expand by adding the new tile's neighbours and removing the tile. The per-tile `ownerOf` and `neighbors` work inside the pass disappears with it, because membership in the frontier is exactly what those tests compute (D-005) |
| `src/core/ai.mjs` | `gapTo` `:128`, its use at `:282` | memoized per decision: `enemies` is computed once at `:207` and does not change during the rung, so each candidate's gap is computed at most once instead of once per pass (D-003) |
| `tests/unit/expansion-scan-identity.test.mjs` (new) | - | the identity golden, the tie fixture, the frontier-equals-full-walk property, and the static rule that the rung no longer walks the map (section 3) |
| `tests/unit/fixtures/decide-golden-t028.json` (new) | - | the order lists the **pre-change** build returned for the A1 fixtures, captured by the evidence script and committed, because a golden that is generated by the build under test proves nothing. **Beside the test that reads it**, which is why it is under `tests/unit/` rather than a new `tests/fixtures/` directory: that path is outside the Architect write scope (O-1) |
| `demo/index.html` | - | the built page, regenerated: it inlines `src/core/ownership.mjs` and `src/core/ai.mjs` (the bundle carries `ownedTiles` at `:320` and `ownedTilesOf` at `:2399`), and the page tests compare it against a fresh build, which any `src/` change requires |

Seven files, and the plan says seven now rather than explaining a fifth file afterwards (T-027's A6 lesson).

Nothing else moves: no rate, no resource, no rule, no copy, no key format, nothing in `src/render/`, `src/ui/`,
`docs/`, `README.md`, `loop/state/` or `tests/adversarial/`.

Beside the seven, the round writes its own record: the decision records under the task's decisions directory and its
evidence under the task's evidence directory, both of which the Architect may write for every task.

## Files

The round writes these seven files, and the plan submit checks each one against the Architect write scope (A-124):

- `src/core/ownership.mjs`
- `src/core/expansion.mjs`
- `src/core/ai.mjs`
- `tests/unit/expansion-scan-identity.test.mjs`
- `tests/unit/fixtures/decide-golden-t028.json`
- `demo/index.html`
- `loop/tasks/T-028-the-expansion-scan-stops-repeating/plan.md`


## 3. The tests, against the six criteria

- **A1 every decision is identical.** An evidence script runs the **pre-change** build on nine fixtures - 4,096 (80x50),
  8,000 (100x80) and 16,000 (160x100) cells, seeds 1, 7 and 13, both nations - and writes the order list each call
  returned. That JSON is committed as `tests/unit/fixtures/decide-golden-t028.json` and the new test replays every fixture
  through `decide()` and compares element for element. The 16,000-cell capture is taken nation by nation with the
  `--nation` / `--orders-out` protocol `bench-t020c.mjs` already documents, because one call at that size exceeds the
  command window; the fixture state is the bench's own deterministic prep (seed, two nations, budget 150, 28% of the land
  per nation, no AI in prep).
- **A2 the scan stops repeating.** In the criterion's words, three pieces of evidence rather than a stronger claim.
  First, `git grep -n tilesInOrder src/core/ai.mjs` returns nothing inside the rung at `:269-295`, which is the
  criterion's first half. Second, the only `ownedTiles` call left in `expansion.mjs` is the fallback at `:18`, which D-002
  keeps on purpose so a hand-built ownership in a test keeps working; the round shows in one line that the AI path never
  takes it, because the AI's ownership is `createOwnership()`'s and carries `ownedIndex` - the plan does not claim a call
  is gone when the fallback keeps it (O-2). Third, the before/after profile with the same script
  (`T-020c/evidence/profile-decide.mjs`, `--cpu-prof`, same case): the self times of `ownedTiles` and `parseKey` in the
  scan, and the scan's share of the split, at 4,096 cells.
- **A3 the cost falls by a measured amount.** Ten-rep medians for one decision (both nations, the bench's decision
  column shape) at 4,000 and 8,000 cells, before and after, same box, with the box named and its speed relative to the
  2026-12-07 box (about 1.6x faster than this sandbox on the 4,096-cell decide case, per the ten-rep note). **Target:
  the 4,000-cell median falls to at most 40% of the pre-change median. Floor: below a 30% cut at 4,000 cells the task has
  failed** and says so rather than reporting a win.
- **A4 the rules are the same expressions.** The filter, the score, the tie-break, the budget and the rung order are
  unchanged; a fixture built so at least two candidates score exactly equal pins the chosen tile per seed, and its
  expected tile is in the golden, so a tie-break that silently changed order turns the suite red. A second test walks the
  same state twice - once through the frontier, once through the full `tilesInOrder` scan - and asserts the two candidate
  sets are equal as sets and in the same order, on fixtures with water, a corner start and a contested border.
- **A5 a refused candidate leaves the state byte-identical.** T-020c's A13 test (`tests/unit/` canonical-state comparison)
  stays green and untouched; the round reports it by name and asserts nothing in it changed.
- **A6 the change is confined.** `git diff --stat` names the seven files above and nothing else; the gate is green on the
  same suite size plus the new tests, and the build round reports the gate's wall clock, because the A1 replay is the one
  new test that is not free.

## 4. What could break, and how it is caught

- **The tie-break picks a different tile.** The whole risk of this task. Caught by A1's nine fixtures x three seeds and by
  A4's deliberate-tie fixture; the frontier is kept in map order precisely so that `best.tied` is built in the same order
  the old scan built it (D-001).
- **The frontier misses a candidate the full walk would have found.** Membership is "unowned land with an owned
  neighbour", which is the old filter verbatim. The dangerous case is a claim made earlier in the same decision: rung 2
  can take an empty enemy tile, so the frontier is built at rung 3 **entry**, after those claims, and each accepted expand
  adds its own neighbours. A4's second test asserts set equality against the full walk on fixtures that include a
  contested border.
- **A stale owned-tile cache.** The cache is keyed by `version`, which `claim` and `transfer` bump, so a pass after an
  accepted expand sees the new list. A4's property test would catch a stale list as a wrong nearest distance, and A1
  would catch it as a wrong order.
- **A stub ownership in an existing test.** `expansionCost` falls back to `ownedTiles` when `ownedIndex` is absent, the
  same shape as T-027's resolved `deps` binding, so a hand-built ownership object keeps working instead of throwing.
- **`gapTo` memoized across a mutation.** `enemies` is captured once at `ai.mjs:207` and the old code re-read it through
  the same closure on every call, so the memo cannot be staler than the array it replaces. If a later rung changes enemy
  ownership, both the old and the new code use the same stale list - the memo does not add that staleness, and the round
  says so rather than claiming it is impossible.
- **The demo page diverges from the source.** Regenerated in the round; the page tests compare it against a fresh build.
- **The gate gets slower.** A1 replays nine fixtures; the round reports the gate's wall clock before and after and, if the
  replay dominates it, says so with the number instead of hiding it.

## 5. Acceptance mapping

| criterion | where it is answered |
| --- | --- |
| A1 every decision is identical | section 3, the nine-fixture golden captured from the pre-change build and replayed by the new test |
| A2 the scan stops repeating | section 3, `git grep` of the rung plus the before/after profile self times |
| A3 the cost falls by a measured amount | section 3, ten-rep medians at 4,000 and 8,000, with the target (60% cut) and the floor (30%) stated here |
| A4 the rules are the same expressions | section 3, the deliberate-tie fixture plus the frontier-equals-full-walk property |
| A5 a refused candidate leaves the state byte-identical | section 3, T-020c's A13 green and untouched |
| A6 the change is confined | section 2's seven files - the golden at `tests/unit/fixtures/decide-golden-t028.json` among them - and `git diff --stat` in the completion report |

## 6. Cost

Seven files: three in `src/core`, one new test, one new fixture, the regenerated page, and no new module or dependency.
One round, plus the recorded before/after runs (the A1 capture and the ten-rep measurement are evidence, not gate work).
No rate, no rule, no resource, no copy, no criterion outside this task re-baselined.
