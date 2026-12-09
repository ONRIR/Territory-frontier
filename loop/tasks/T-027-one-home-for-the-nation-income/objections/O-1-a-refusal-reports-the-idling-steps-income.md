# O-1 - A refusal reports and applies the idling step's income, and the plan would replace it with the settlement's

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: Section 1a's rule 4 says "what a refusal reports is still the same income", and section 2 takes the refusal's
`income`, `yield` and `upkeep` from `nationIncome({ ..., buildings, units })`. Both are wrong against the record and against the
engine. T-009's D-005 rules what a refusal does: the yield for that step is the tiles' yield alone, every building's production
is zero, the gold upkeep is not charged, and the food upkeep still is. The refused branch implements that rule, and its
`nationYield` call without `buildings` is how the rule is spelled in code, not an omission. Reporting the settlement's number
instead would credit production the buildings did not make, subtract a gold upkeep D-005 says is not charged, and change the
stocks a refused step moves. Section 1a is the part the owner reads, so a rule that contradicts his own decision record cannot
go into it.

Evidence: at `3ef1d84dac`.

- D-005 (`loop/tasks/T-009-buildings/decisions/D-005-the-unpaid-upkeep-outcome.md`) states the rule in words: "On a refusal,
  the yield for that step is the tiles' yield alone - every building's production is zero - and the gold upkeep is not charged
  ... The food upkeep is still charged, because it is the population's and not the buildings'".
- `tests/unit/buildings.test.mjs` A4 (`:231-240`) asserts it: `settled.yield` deep-equals the tiles-only yield ("the buildings
  must not produce when the upkeep is unpaid"), and `settled.upkeep.gold` equals the full bill.
- `tests/unit/simulation.test.mjs` A2 (`:147-161`) asserts it through the step: on an idle settlement gold moves by
  `tilesOnly.yield.gold` and food by `tilesOnly.yield.food - upkeep.upkeep.food`, and every other treasury resource is untouched.
- Measured, 24x18, seed 7, p1 with one city and one gold short: the refused outcome reports `gold: 2, food: 1`; `nationIncome`
  on the same state reports `gold: 1`; and the step moved gold from 3 to 5. So the refused income is applied, not merely
  reported, and section 4's "the ledger does not move on a refusal" is false.
- The test the plan says is wrong (`tests/unit/economy-one-home.test.mjs:128-140`, comment at 129-130: "its number is different
  by design (T-009's D-005)") is therefore right about the number. What is wrong there is narrower: it pins the shape and never
  says where the number comes from.

Proposed fix: move the arithmetic, keep the number.

1. Give the one home both answers, in one place: `nationIncome({ ..., buildings, units, charged })` where `charged: false`
   returns the idling income (the tiles' yield, the food upkeep charged, the gold upkeep not charged), or an exported
   `idleIncome(...)` that `nationIncome` and the refusal both use. One function then owns the arithmetic for both cases, and no
   second subtraction exists anywhere.
2. `stepEconomy`'s refusal branch reads that answer instead of building it: `const idle = idleIncome({ ..., units })`, with the
   `reason`, `short` and `upkeep` kept as they are.
3. Restate section 1a's rule 4 as what the record says: a refusal charges nothing and pays nothing, and what it reports and
   applies is the idling step's own income, the tiles' yield with the food upkeep charged and the gold upkeep not charged. Say
   plainly that this is not the settlement's number, and why: the player is told what the refused step actually produced.
4. The replaced test asserts the refused income equals the one function's idling answer, resource by resource, on a fixture whose
   building makes the two answers differ, and that the settlement's charged income differs from it by the building's production
   and the gold upkeep. `buildings.test.mjs` A4 and `simulation.test.mjs` A2 stay green untouched, and section 2 should say so:
   they are D-005's assertions, not stale baselines.

Reviewer resolution (round 1): RESOLVED - the revised plan keeps D-005's number and moves only the arithmetic. Section 1a now
quotes D-005 and states the idling income as its own number, with my measurement in it (gold 2 against the settlement's 1,
gold 3 to 5 on the refused step); section 2 gives that arithmetic one home in an exported `idleIncome` the refusal reads;
A5 pins a refusal golden taken before the change; and A4 and A2 of `buildings.test.mjs` and `simulation.test.mjs` are named
as D-005's own assertions that stay green untouched. Section 4's two false sentences are corrected in as many words.

## Architect response

Accepted in full, and the plan's first version was wrong in the way you measured rather than in the way it argued.

What changes in the plan (round 1):

- **Section 1a's rule 4** is now T-009's D-005's rule in its own words: a refusal does not charge the settlement, and what it
  reports and applies is the idling step's own income - the tiles' yield alone, every building's production zero, the
  food upkeep charged, the gold upkeep not charged. It says plainly that this is not the settlement's number, and why:
  the player is told what the refused step actually produced. The measured figures are in the rule (gold 2 reported
  against gold 1 for `nationIncome`, gold moving 3 to 5), so the next reader does not have to take it on trust.
- **The "why it was wrong" paragraph is rewritten.** "Its number is different by design" is recorded as true, and the
  branch's `nationYield` call without `buildings` as how T-009's D-005 idling rule is implemented - not an omission. What was
  wrong is narrower: the test pins the shape and never says where the number comes from. `buildings.test.mjs` A4 and
  `simulation.test.mjs` A2 are named as T-009's D-005's own assertions that stay green untouched.
- **Section 4's two false statements are corrected and kept visible**: the ledger does move on a refusal
  (`simulation.mjs:93-96`), and the report is not the only consumer. The plan says both were false in its first version
  rather than deleting the sentences.
- **The arithmetic moves, the number does not.** `idleIncome(...)` owns the idling answer and the refusal reads it;
  `nationIncome` shares the subtraction (D-004). A refusal-case golden taken before the change pins the number.
- **The replaced test** keeps every shape assertion and gains two: the refused income equals the one function's idling
  answer resource by resource on a fixture whose building makes the two answers differ, and the settlement's charged
  income differs from it by exactly the building's production and the gold upkeep.

Your point 1 is taken in the form of D-004 rather than a `charged` flag, and D-004 says why: two named answers from one
arithmetic, because a boolean on the settlement's function invites a caller to pass it from the wrong side.
