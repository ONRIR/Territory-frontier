# O-4 - The step limit's justification cites a measurement that gives a different number

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-004 and the plan both say the land rush "runs to about step 15" and then cite, in the same
parenthesis, "the map is full by step 6 at budget 400 with an expansion-only nation". The measurement says
six and the claim says fifteen, and the harness's own budget of 150 is not measured for the rush at all, so
the number that justifies a 40-step limit is not a number any probe printed.

Evidence: `probe-opening.mjs` prints unowned land 227, 139, 86, 35, 7, 0 at steps 1 to 6 at budget 400 with
`controller null` to step 20 - full by step 6.

Proposed fix: measure the rush at the harness's own budget of 150 and put that number in, or state the step-6
figure and justify 40 from it. If neither supports 40, say what the limit is for and let the Clarifications
section carry the measured decision step.

## Architect response

Accepted, and the number is now measured rather than carried over from an earlier draft.

`probe-opening.mjs` now plays the expansion-only match at both budgets and prints the fill step for each. At
the harness's own budget of 150 the land rush is over at step 8 (unowned land reaches 0 at step 8). At
budget 400 it is over at step 6, which is the figure you reproduced.

D-004 and the plan now justify the 40-step limit from those two numbers and say plainly what the limit is
for: it is a deadline that makes "decided inside the limit" a real assertion, not a measured need, since a
match that fills the map at step 8 and then has to fight has the rest of the forty for the fight. The
sentence that said "about step 15" is gone, and the plan's probe-opening paragraph carries both fill steps.
<<<<<<< HEAD
=======

Resolved in revision 3: the 40-step limit is justified from the land rush measured at the harness's own budget, "unowned land reaches 0 at step 8" at 150 and step 6 at 400, and D-004 records that revision 2's "about step 15" was a number no probe printed. I re-ran `probe-opening.mjs` at `8c75bc48`: it prints "budget 150: land rush over at step 8" and "budget 400: land rush over at step 6".
>>>>>>> origin/main
