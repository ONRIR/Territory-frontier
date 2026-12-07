# D-006 - Never bankrupt: the settlement invariant and the army cap

Status: decided. Rev 1, 2026-12-07.

## Context

T-008's D-004 refuses a settlement a nation cannot pay, and a refused settlement means no income that
step. Measured in `probe-policy.mjs`: p2 was squeezed to four tiles with one gold and was refused its
settlement every step from step 3 to step 30, so it never earned again. A nation in that state is
frozen, not beaten, and the match cannot be decided by map control while it holds tiles.

The same probe showed the other half of the trap: p1 finished with 765 units against 642 gold of income,
so its upkeep alone exceeded its income. A policy that recruits to the treasury rather than to the
income builds an army that eats its own nation.

## Decision

Two invariants, checked before any command is issued:

1. **The settlement is paid.** `balance >= upkeep` before `end-step` is ordered. If it is not, the
   policy spends nothing this step (it does not disband; there is no such command), so the land's
   production can pay the next one.
2. **The army is capped by income, not by the treasury.** The recruit target is bounded by
   `income_gold - land_budget - building_budget`, since a unit costs 1 gold a step for ever. The
   treasury is what a nation may spend; the income is what it may owe.

Both are read from the engine's own functions (`nationUpkeep`, the ledger's `balanceOf`, the economy's
income for the step), never recomputed by the AI.

## Consequences

- A4's "treasury never negative at any step" is a consequence of the invariant rather than a hope.
- The AI's army is smaller than its treasury could buy, which is the point: the crude probe's 765 units
  on 642 gold is a nation that would have been refused its settlement the step the land stopped paying.
- The invariant is testable in isolation: a state with a treasury below upkeep must produce no spending
  command at all, and the test for A4 asserts exactly that.
