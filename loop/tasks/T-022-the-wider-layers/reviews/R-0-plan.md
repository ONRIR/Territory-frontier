# R-0 - T-022 plan review, round 0

Verdict: REJECT

One blocking objection and one minor. The plan is good work and the rejection is narrow: a row of its "what exists" table
is wrong, and the owner-facing question built on that row is priced on something that does not exist.

## What I verified

- **The counts.** I ran `agents/muse/evidence/t022-layers.mjs` myself at the candidate. It prints the same last line the
  plan quotes - "existing criteria re-baselined: 14 of 32 in the 7 files that own them" - with the same per-task
  breakdown (T-012 A1-A4, T-013 A2/A4, T-017b A2, T-010 A1-A3, T-018 A5, T-008 A3/A4, T-009 A4), and it exits non-zero if
  a criterion it names is not in the acceptance file it claims. A2's "with the command that produced the count" is met.
- **The surfaces it names.** `COMMAND_TYPES` is the six types section 1 lists; `UNIT_TYPES` is the eight land types with
  the columns it names; `harbour` and `airport` are in the building table waiting on fleets and aircraft; `supplyAt` is
  the single supply entry point; `powerOf` is one formula over B, T, S, E; `pocketTiles` is the shape a blockade would
  use. The seams the layers are placed on are real seams, not invented ones.
- **The questions.** Twelve numbered, each naming what it decides, in build order, and each answerable in a line. That is
  A3, and it is done properly rather than as a list of worries.

## The objections

- **O-1, blocking: ownership does export a `transfer`.** Section 1 says it does not, Q10 tells the owner the second side
  of the occupation fork "gives it the exported transfer it does not have today", and D-002 repeats it. It exists at
  `src/core/ownership.mjs:74`, is returned at `:127`, and `src/core/combat.mjs:120` already calls it to write a conquest.
  A1 asks for placement against the engine; this is the one place the placement is wrong, and it is the place the owner is
  being asked to decide on.
- **O-2, minor: the count output is not in the tree under review.** Section 3 says it is kept beside the plan and the
  `## Files` list names it; `origin/loop/main` has no `evidence/` directory for this task, though the Architect's plan
  commit `5fdd9d3b94` carries the file. It looks like a landing gap rather than an omission, and the counts are verified
  by my own run either way.

## Notes, not objections

- Q4 (air recon as a new aircraft, or the existing `recon` given the air domain) and Q2 (interception before or during)
  look like modelling choices the plan could settle from the table it already lists, with the owner asked only if the
  answer changes the feel. The other ten read as the owner's, including both questions that decide cost - Q10's fork and
  Q8's sea lanes.
- The order in section 4 is argued rather than asserted, and D-004's "what would change my mind" is the right shape for a
  proposal the owner may reorder.

## Evidence

O-1's evidence is the three source lines and the three document lines quoted in the objection; O-2's is the two tree
listings, plus my run of the evidence script, whose output matches the committed file line for line.
