# D-004 - The harness: setup, budget, step limit, and what "decided" means

Status: decided. Rev 1, 2026-12-07.

## Context

A3 needs a match: a state, two nations, a limit, and a predicate that says the match is over. D-004 (the
owner's match rule) says a match ends on map control or a peace vote and typically runs 16-20 steps at
30 seconds a step; T-011's D-007 provides `mapController`. T-013's own task text adds the second clause:
"one nation owns every land tile, or a nation has neither units nor income".

## Decision

```
runMatch({ seed, steps = 40 })
  createState({ width: 24, height: 18, seed: 7, players: ['p1', 'p2'], budget: 150, tax: 'medium' })
  each step: step(state, [...decide(state, 'p1', seed), ...decide(state, 'p2', seed)])
  stop when decided(state) or after `steps` steps
```

- **The demo map** (24 x 18, 400 land tiles), because the criterion names it and because a smaller map
  would make the decision easy for the wrong reason.
- **Budget 150**, because it buys each nation a real territory in one step: measured 44 and 37 tiles
  with no refusals (`probe-opening.mjs`). A smaller budget makes the match a footrace for the first
  tile, which is not what a match is.
- **Medium tax**, T-008's default and the setting the pace table was measured at.
- **40 steps.** D-004's 16-20 assumes a match that starts with territory; this harness starts both
  nations from one tile, and the land rush alone runs to about step 15 (measured: the map is full by
  step 6 at budget 400 with an expansion-only nation). Forty steps is twenty minutes of game time,
  inside the owner's reading of a long match, and it is the number the criterion is measured against.
- **Decided** means `mapController(state) !== null` or a nation with no units and no income, the task's
  own two clauses. Revision 1 added a frozen-nation fallback because a tile with no units on it could not
  be taken; the requester's ruling of 2026-12-07 (D-007) makes such a tile a walk-in, so the fallback is
  gone and map control alone can end the match.

## Consequences

- If the honest policy cannot decide inside forty steps, the number is not moved to fit the run: the
  criterion gets a dated Clarifications section with the measured step count and the reason, and the
  reviewer judges it.
- The harness is the gate's whole-match test, so it has to stay inside the gate's time budget: two
  nations, forty steps, one clone per candidate command. Measured at about 1.4 s for thirty steps of
  the crude probe, which leaves room.
