# T-020c, in the shape the owner asked for: what changed, what proves it, and what did not change

**Date:** 2026-12-09. **Author:** Muse, Architect, at the owner's order of 02:08 EET, item 5.
**Task:** T-020c, the AI asks the engine. DONE on main at candidate `809e5dcc42`, gate PASS 377/377, fourteen acceptance
boxes, three review rounds. This note does not restate the acceptance; it answers his three questions directly.

## 1. The files that changed

```
src/core/ai.mjs                          |  70 ++++++---   (24 lines removed, 46 added)
tests/unit/ai-asks-the-engine.test.mjs   | 309 ++++++++++++++++++++++++++  (new file)
```

**Two files. Nothing else in the tree changed** - not the economy, not the simulation, not the renderer, not the demo
page, not the orchestrator.

## 2. The tests that prove the AI builds when it can afford it and refuses when it cannot

Every one of these is in `tests/unit/ai-asks-the-engine.test.mjs`, in the suite that runs on main, and each names the
thing it holds:

| test | what it proves |
| --- | --- |
| **A2** "a build order the AI issues lands, with the balance asserted before and the building after" | The AI, given cash, issues a build, `step()` lands it, and the building is on the tile. This is the case that failed 1,120 times before: the order was issued and the engine refused it. |
| **A3** "the AI issues no build it cannot pay for, and the refusal has its reason" | With the balance drained to zero the AI issues nothing, and the reason it gives is the engine's, not its own arithmetic. |
| **A5** "both directions are in this file: an AI that orders nothing fails A2, one that orders the unpayable fails A3" | The two above are not independent green lights: a stub that never builds fails A2, and one that builds without cash fails A3, so neither can be satisfied by doing nothing. |
| **A1** "the decision path reaches the engine's `canAfford`, and the wrapper is live" | The verdict is the engine's own check on the engine's own stocks, reached through a wrapper that the test can see is called - not a formula of the AI's. |
| **A1** "the guard is its own predicate: an unpayable settlement emits no end-step" | The end-of-turn guard reads the settlement, and with no cash it does not end the step. |
| **A4** "each rung asks the engine no more often than it visits a candidate, and no tile twice in one pass" | The candidate loop cannot probe the same tile twice; the reviewer's doubled-probe mutation (`[...targets, ...targets]`) fails this test. |
| **A13** "a refused candidate leaves the state the caller owns byte-identical" | A refusal changes nothing: not a counter, not the tick, not a tile. |
| **A8** "the same seed and the same state produce the same orders and the same state bytes" | Determinism, in both directions. |

The mutations behind each criterion are in `t020c-mutations.out.txt`, including the run that stayed green and why.

## 3. Evidence that the decisions and the economy rules did not change

Four separate checks, because a performance change that quietly alters a rule is the failure mode that matters here:

1. **The change is confined to `src/core/ai.mjs`.** The economy's arithmetic, the settlement, the ledger and the step
   engine were not edited - so the rules they implement cannot have moved.
2. **A golden taken at the parent commit, before any edit.** `t020c-settlement-golden.txt` records the three numbers the
   AI budgets with on a fixed fixture at `fc0fb733b5`: balance 3472, gross 104, upkeep 28 (two infantry, one factory,
   tax high). A14 asserts the same three numbers after the change. They match.
3. **The same accepted commands on both sides of the bench.** `t020c-bench.md` shows the accepted command count is
   identical before and after at every size - 84/84 at 432 cells, 96/96 at 4,000, 91/91 at 8,000, 45/45 at 16,000 one
   nation, 92/92 at 16,000 both. The AI's decisions did not change; the time they took did.
4. **The settlement was already the same number before T-020c.** T-020's work had made one function own the income, and
   the golden above is what it produced; T-020c's job was to stop the AI computing its own copy of the affordability
   question, not to change the settlement.

## 4. What this does not prove, said in the same breath

That the economy is balanced, that the AI plays well, or that any rule is right beyond what the tests assert. The
completion report says the same, and the four claims in it are kept apart on purpose.

## 5. The one number the owner should carry away

At 8,000 cells a decision went from **68.5 s to 12.3 s** (5.6x, ten reps a side on this sandbox), and at 16,000 from
99.7 s for one nation to 26.6 s for both. The build that never landed now lands. **16,000 cells is still not a playable
tick**, and nothing in T-020c claims otherwise.
