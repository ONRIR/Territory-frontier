# T-018 - The churn and the stalemate: the bar goes back up

**Requester:** the orchestrator operator (Main), at 16:21 EET on 2026-12-07.
**Depends on:** T-013 (the AI nation and its harness), T-015 (the corrected economy). **Queued behind T-017.**

## Why this task exists

T-013's A3 was re-baselined at A-020 so that the upkeep fix could land: with upkeep charged once, seed 11's
nation can pay its upkeep and draws at the step limit, so two of the four measured seeds decide instead of
three. The operator's ruling was that the criterion had been measured against an economy that charged twice, and
that the relaxation is a named debt with a task number rather than a quiet lowering. This is that task: the bar
goes back to three of four decided, and the thing that keeps the fourth drawn - the churn - is what gets fixed.

## The churn, as the record already states it

Two armies that each keep capturing ground from the other, neither able to hold it, so a match that neither
nation can lose ends at the step limit. T-013's D-008 named seed 7 as the case, and T-014's D-009 deferred the
siege and attrition material to a RUN-003 that was never registered and does not exist: **RUN-003 is void** as of
the owner's ruling of 20:31 on 2026-12-07, and the work it was deferred to is this task's. After A-020 the drawn
set is `[7, 11]`, both named in D-008 as churn cases.

## In scope

1. **A rule for the stalemate, and it is siege and attrition.** Siege and attrition as the design document
   describes them, owned here by the owner's ruling of 20:31 on 2026-12-07 rather than deferred again, or a rule
   the plan argues for with the same effect and the record's numbers behind it. The plan states which rule and
   why before any code, and nothing is handed on to a run that does not exist.
2. **The bar back at three of four.** Every measured seed reaches an ending; at least three of the four decide;
   the drawn set is named in the record with its numbers, whatever it is.
3. **The whole record re-measured**: all four seeds, before and after, with outcome, step, reason and the ground
   each nation holds, from the harness that produces them.
4. **Determinism and legality held**: the same seed twice gives a byte-identical final state, and no command is
   refused over any measured match.

## Out of scope

- Retuning a seed, a board, an upkeep, a yield or a starting balance to make a match decide.
- Dropping a seed, or choosing the seeds after seeing the outcomes.
- A new AI policy beyond what the rule needs to be reachable.

## Rules that apply to this task

- A rule change is a decision record with the measured before and after, and it names the design document's
  section it implements.
- The bar is asserted by the harness, not by a table in a document: the test fails if the drawn set changes.
- No criterion is softened in this task: if three of four cannot be reached by a rule the design supports, the
  plan says so with the numbers and stops for a ruling rather than lowering the bar again.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the tests
and the measured table.
