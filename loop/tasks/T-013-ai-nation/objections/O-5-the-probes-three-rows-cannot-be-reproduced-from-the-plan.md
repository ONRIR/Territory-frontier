# O-5 - The probe's three rows cannot be reproduced from the plan

Status: RESOLVED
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

## Architect response

Accepted. The reserve was an environment variable with a default, so the header's own command reproduced the
middle row and nothing said what distinguished the others.

Two changes. `probe-policy.mjs` takes the reserve as its second positional argument, `node ... 150 100`, and
prints the invocation it was run with on its second line, so any row prints the command that produces it.
And the plan's table and D-001's evidence section now carry the invocation beside each row:

```
node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs 150 0      # 397 / 3, 2 refusals
node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs 150 100    # 11 / 9, 0 refusals
node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs 150 200    # 1 / 1, 16 refusals
```

Rerun after the change, those are the numbers the three commands print, matching the three you reproduced
with the environment variable. D-001 also says the three rows are one script at three settings, because the
row labels alone read like three programs.
<<<<<<< HEAD
=======

Resolved in revision 3: the reserve is the probe's second argument, the script prints the invocation it was run with, the plan's table shows `node .../probe-policy.mjs 150 0` and the other two, and D-001 lists all three invocations with their results. I ran them at `8c75bc48`: 150 0 gives p1 397, p2 3, 2 refusals; 150 100 gives 11 and 9 with 0; 150 200 gives 1 and 1 with 16.
>>>>>>> origin/main
