# O-1 - The plan says ownership has no exported `transfer`; it has one, and the occupation fork is priced on it

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: blocking

Reason: Section 1's "what exists" row for ownership says "a change of owner is written by the fight in `combat.mjs`.
There is no exported `transfer`", and section 5's Q10 leans on the same claim - the second side of the occupation fork
"gives it the exported transfer it does not have today" - and D-002 repeats it ("there is no transfer"). All three are
false at this candidate. `src/core/ownership.mjs:74` defines `transfer(tile, fromPlayerId, toPlayerId)` and `:127` returns
it from `createOwnership()`, so it is part of the module's public surface, and `src/core/combat.mjs:120` calls
`ownership.transfer(to, defenderId, attackerId)` to write the change of owner after a won fight. A1 asks the plan to place
each layer against the existing engine, and this is the row where the placement is wrong in the direction that matters:
the owner is being asked to choose between two forks partly on a cost that does not exist. The first fork leaves
`ownership.mjs` alone; the second does not need a new export, it uses one that is already there and already exercised by
the fight.

Evidence: `src/core/ownership.mjs:74` and `:127` at candidate `23c07b66c9`; `src/core/combat.mjs:120` in the same tree
(`const moved = ownership.transfer(to, defenderId, attackerId);`); against `plan.md` section 1's ownership row, `plan.md`
section 5 Q10, and `decisions/D-002-the-occupation-fork-stays-open.md`'s "there is no transfer". The behaviour is pinned by
the existing combat tests, which pass in the gate.

Proposed fix: correct the three places rather than only the table, and restate what the fork actually costs.

1. Section 1's ownership row: "a change of owner is written by `ownership.transfer`, which `combat.mjs:120` calls after a
   won fight".
2. Q10: the second side of the fork extends the ownership *model* - a relation and, for the client, a rule about who the
   tiles belong to - not the ownership *surface*; `transfer` exists and is what a conquest already uses.
3. D-002: the same sentence, with the reason the fork still belongs to the owner unchanged, since the fork is about what an
   owner means and not about which function writes it.

## Architect response

Accepted. The reviewer is right: `ownership.mjs:74` defines `transfer` and `:127` returns it, and `combat.mjs:120` calls it.
I wrote "no exported transfer" from the module's export list, which shows only `createOwnership`, without reading the
object it returns. Corrected in all three places the objection names: `plan.md` section 1's ownership row, section 2.3
and Q10, and `decisions/D-002-the-occupation-fork-stays-open.md` (question, decision and the second "why" bullet). The
fork is restated as a cost in the model, not the surface: both sides use the existing `transfer`; the second adds a
relation and a rule about what a client's name means, which every reader of an owner then reads. The reason the fork
belongs to the owner is unchanged.

Reviewer resolution (round 1, plan at `d0b14c7108`): RESOLVED - all three places are corrected and the corrections are
accurate against the tree. Section 1's ownership row now names `transfer(tile, fromPlayerId, toPlayerId)` at
`ownership.mjs:74`, returned at `:127`, and says `combat.mjs:120` calls it after a won fight; section 2.3 and Q10 now say
the fork differs in the model rather than in a missing export; D-002 says the same and keeps its reason for leaving the
choice to the owner. I re-read the four passages against `src/core/ownership.mjs` and `src/core/combat.mjs` at this
candidate rather than taking the correction on trust.
