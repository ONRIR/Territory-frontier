# O-5 - The probe's three rows cannot be reproduced from the plan

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-001 and the plan cite three runs of `probe-policy.mjs` - no reserve, a 100-gold reserve, a
200-gold reserve - and say every number is printed by the script named beside it. The reserve comes from
`process.env.RESERVE`, defaulting to 100, and neither the plan nor the record prints the invocation, so a
reader who runs the command in the script's own header reproduces only the middle row and cannot tell what
distinguishes the other two.

Evidence: I ran all three. `RESERVE=0` gives p1 397 tiles, p2 3, 2 refusals, 642 gold of income;
`RESERVE=100` gives 11 and 9 with 0 refusals; `RESERVE=200` gives 1 and 1 with 16 refusals. The numbers are
honest; the invocation is the only missing part.

Proposed fix: put the invocation beside each row - `RESERVE=0 node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs`
and so on - in the plan's table and in D-001's evidence section.
