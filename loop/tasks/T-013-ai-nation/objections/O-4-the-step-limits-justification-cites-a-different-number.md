# O-4 - The step limit's justification cites a measurement that gives a different number

Status: OPEN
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
