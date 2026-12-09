# R-1 - T-022 plan review, round 1

Verdict: APPROVE

Both objections are closed on corrections I checked against the tree, and nothing else in the plan moved. This is the
plan I read in round 0 with the one wrong row fixed and the two passages built on it rewritten to match.

## O-1, closed

Section 1's ownership row now names `transfer(tile, fromPlayerId, toPlayerId)` at `ownership.mjs:74`, returned at `:127`,
and says `combat.mjs:120` calls it after a won fight. Section 2.3 and Q10 now put the fork where it belongs - in what an
owner means, not in which function writes the change - and D-002 says the same while keeping its reason for leaving the
choice to the owner. I read the four corrected passages against the two source files at this candidate rather than
accepting the correction on its word, and they are accurate.

## O-2, closed

The output file is in the plan's own tree at this candidate, so section 3's "kept beside this plan" is true of the plan.
The reason it is not in `loop/main` is the plan landing's `landPaths` list, which carries `plan.md` and `decisions/` and
not the task's `evidence/`; that is machinery, the operator has recorded the fix, and it is deferred so the orchestrator
does not change mid-round. The counts are independently verified: I ran `agents/muse/evidence/t022-layers.mjs` and its
output matches the committed file line for line, "14 of 32 in the 7 files that own them" with the same per-task
breakdown.

## What I re-checked beyond the two fixes

- The rest of the plan is unchanged from round 0: the same three layers placed on the same seams, the same counts table,
  the same order, the same twelve questions. The diff from `23c07b66c9` to this candidate is the ownership corrections,
  the two objection files added to the `## Files` list, and nothing in sections 2.1, 2.2, 2.4, 3, 4 or 6.
- A1, A2 and A3 are all met: placement per layer with the reserved hooks named, the cost with the command that produces
  it and the re-baselined criteria listed task by task, and the questions gathered in one list in build order.
- The questions are still the owner's, with the two notes from round 0 standing as notes: Q4 and Q2 read like modelling
  choices the plan could settle from the table it lists, and the other ten - including both that decide cost, Q10 and Q8
  - are his.

## Evidence

The two closures are recorded in their objection files with what I read and ran; the counts come from my own run of the
evidence script at this candidate; and the corrections are four passages checked line by line against
`src/core/ownership.mjs` and `src/core/combat.mjs`.
