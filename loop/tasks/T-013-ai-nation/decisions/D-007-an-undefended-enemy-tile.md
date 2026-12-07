# D-007 - An undefended enemy tile is taken, and the two notes R-1 left open

Status: decided by the requester's ruling of 2026-12-07 12:50 EET. Rev 3, 2026-12-07.

## Context

R-1's review of T-012 left two notes open, and the requester asked for both to be cleared in this
round's records rather than carried again:

1. T-012's D-007 does not say what happens to a move onto an enemy tile with no units on it. The code
   refuses it, because D-006's `resolveFight` needs a defender with units.
2. `parseUnitLine` has no caller in a load path, though T-012's D-005 claims a property about the byte
   form.

Both are real. The first is not only a documentation gap: it is a hole between two records, and it
blocks A3. Measured: a nation frozen on four tiles with one gold cannot raise men, so its tiles hold
nobody, and the enemy on 397 of the map's 400 land tiles can never take the last three
(`evidence/probe-policy.mjs`). Map control is unreachable and the match cannot be decided.

## Decision

**1. The move takes an undefended enemy tile.** No fight, no casualties, no experience points: the group
walks in, ownership transfers, the tile is the mover's.

The ruling is the orchestrator operator's, at 12:50 EET on 2026-12-07, in his message to the architect:
the owner's win condition is one nation owning every owned tile, so if an undefended tile can never be
taken, map control is unreachable and the match cannot be decided by the rule the owner set. A tile with
nobody on it is a walk-in, not a battle. D-007's destination table already calls the move an attack, and
an attack on nothing resolves as a capture.

Provenance, stated precisely because this is the one rule change in the task: the owner set the win
condition, and how a move resolves on a tile nobody holds is an engine decision under it, taken by the
operator and attributed to him rather than to the owner. The ruling rests on the operator's message at
12:50 EET, which is the authority this loop gives the plan's requester.

So this fills a hole between two records rather than changing a fight: no fight that D-006 resolves
changes outcome. It is still a change to the engine's behaviour, and T-013's out-of-scope list forbids
those, so it waited for the requester's yes and has it.

What the code round changes, in `src/core/army.mjs`: `move` classifies the destination first, as D-007
says, and the enemy-at-distance-one branch now splits on whether the tile holds any unit record for its
owner. If it does, the fight runs exactly as D-006 resolves it. If it does not, the group moves onto the
tile, ownership transfers, and the tile is captured with no fight, no loss on either side and no points.

What the policy does with it: an undefended enemy tile is a free capture, so the fight rung takes it
before any contested tile (it costs nothing and denies the enemy production), and the attack margin
applies only where there is a defender.

**2. `parseUnitLine`.** No caller in a load path exists because no task in RUN-002 has save or load:
T-012's D-005 guards a property about the byte form that the parser enforces and the tests exercise
directly. T-012's D-005 carries a dated Clarification saying exactly that, and naming save and load as
the task that will call it.

## Consequences

- A3 is reachable: the winner can take the last tiles of a nation that can no longer raise men, so map
  control decides the match and the harness needs no frozen-nation fallback (D-004).
- T-012's D-007 carried a Clarification dated today saying the move is refused. It is corrected in place
  and dated, naming this record as the decision that authorised the change, so the two records agree
  with each other and with the code the next round writes.
- This is T-013's only rule change, and it is the one the requester approved by name. Any further one
  goes back to him first.
