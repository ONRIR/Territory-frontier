# D-001 - The spend ladder, and why land comes before men

Status: decided. Rev 1, 2026-12-07.

## Context

The policy has one purse a step and six things it could do with it. T-008's D-005 measured the pace:
income is a function of the tiles you hold, a tile costs gold that rises with its distance from your
territory, a unit costs 25 gold to raise and 1 gold a step to keep, and a typical match is 16-20 steps.
So the order the rungs are tried in decides the match, and it is not a matter of taste.

## Decision

Six rungs, in this order, each spending what the one above left: settle, fight, expand, build, recruit,
march.

The argument for the order:

- **Settle first**, because it is the only rung that produces anything, and the engine refuses a
  settlement the treasury cannot pay (T-008's D-004). A refused settlement is a nation that never earns
  again, so it comes before every rung that spends.
- **Fight before expanding**, because a captured tile costs no gold at all and denies the enemy its
  production at the same time. Nothing else in the game gives a tile for free.
- **Expand before recruiting**, because a tile produces every step for ever and a unit costs gold every
  step for ever. Measured: a nation that expanded first reached 397 of the map's 400 land tiles by step
  21; the first draft recruited first and stalled at about seven tiles, because the men ate the coins
  the tiles needed.
- **Recruit before marching**, because a stack with no men has nothing to march and an empty march
  costs a step of the match.
- **Build when the surplus is idle**, because a building raises a yield without taking land, and the
  crude policy built nothing and finished at 397 tiles with only 642 gold of income.

The reserve that keeps the army affordable is a **share of this step's income**, never a fixed number
in the treasury. Measured: a fixed 100 gold reserve blocked expansion almost completely (eleven tiles at
step 30) and a fixed 200 gold reserve blocked it entirely (one tile each, sixteen refusals), because a
small nation's income is small and a threshold in coins strangles exactly the nation that needs to grow.

## Consequences

- The land budget for a step is what the treasury holds after upkeep and the army target, so the AI
  cannot spend itself into a settlement it cannot pay (D-006).
- The policy's choices are comparable across budgets: the same ladder plays a 150-gold start and a
  400-gold start, which is what lets the harness fix a budget without the policy knowing it.
- The order is a decision, not a heuristic: a reviewer can point at the run that would falsify it (a
  nation that recruits first and still wins the map race) rather than arguing about taste.

## Evidence

`evidence/probe-opening.mjs` and `evidence/probe-policy.mjs`, both runnable, both printing the numbers
above and the invocation they were run with. The three reserve rows are one script at three settings, not
three scripts (O-5):

```
node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs 150 0      # 397 / 3, 2 refusals
node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs 150 100    # 11 / 9, 0 refusals
node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs 150 200    # 1 / 1, 16 refusals
```

The second argument is the reserve in gold, so a reader reproduces the row rather than guessing what
distinguishes it. The probe is a crude version of the ladder, not the implementation.
