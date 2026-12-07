# D-007 - An undefended enemy tile, and the two notes R-1 left open

Status: decided, one part needing the requester's yes. Rev 1, 2026-12-07.

## Context

R-1's review of T-012 left two notes open, and the requester asked for both to be cleared in this
round's records rather than carried again:

1. T-012's D-007 does not say that a move onto an enemy tile with no units on it is **refused** rather
   than taken. The code refuses it: D-006's `resolveFight` needs a defender with units.
2. `parseUnitLine` has no caller in a load path, though T-012's D-005 claims a property about the byte
   form.

Both are real. The first is not only a documentation gap: it is a hole between two records, and it
blocks A3.

## Decision

**1. The undefended tile.** D-007's destination table says an enemy tile at distance 1 is "an attack
(D-006)", and D-006 refuses a fight with no defender. So today a tile whose stack was destroyed, or
whose owner can no longer pay to raise men, can never change hands - and the measured consequence is
that a bankrupt nation freezes on four tiles and the match never reaches map control
(`probe-policy.mjs`: p1 397, p2 3, `controller null` at step 30).

T-013's position: **the move takes an undefended enemy tile**, with no fight and no loss, because the
table already calls it an attack and an attack on nothing is a walk-in. This fills a hole rather than
changing a rule - no fight that D-006 resolves changes outcome.

It is still a change to the engine's behaviour, and T-013's out-of-scope list says "any change to the
rules it plays by". So it needs the requester's yes before the code round touches `resolveFight`. If the
answer is no, the AI never attacks an undefended tile (it cannot), the harness's decision predicate
carries the frozen-nation clause D-004 defines, and A3 is measured against that; the plan states the
consequence rather than stretching "decided".

**2. `parseUnitLine`.** No caller in a load path exists because no task in RUN-002 has save or load:
T-012's D-005 guards a property about the byte form that the parser enforces and the tests exercise
directly. T-012's D-005 carries a dated Clarification saying exactly that, and naming save and load as
the task that will call it.

## Consequences

- The clarification in T-012's D-007 now states the behaviour as it is, so the record no longer leaves a
  reader to guess, and it points here for what fills it.
- The clarification in T-012's D-005 removes the implication that a load path uses the parser today.
- One question goes to the requester with this plan: may T-013 change the move so an undefended enemy
  tile is taken?
