# O-6 - Two places still carry the claims O-5 removed: section 9 calls p95 stable, D-004 names the architect's box

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: plan
Severity: minor

Reason: O-5's edits landed (D-002, D-004's figures, 3.5 and section 2 all match the committed outputs, checked cell by cell;
0.033 / 2.927 is 1.13%, and 2.927, 2.693, 3.030, 2.671 span 0.359 ms, so "within 0.36 ms" is true). Two leftovers say the
opposite of what the fix says. (1) `plan.md` section 9, line 234: "p95 is quoted as the stable figure" - section 2 now says the
first run, 5.422 ms, is the outlier, so the plan contradicts itself. (2) `D-004` line 11: "Measured on the architect's box" -
the committed heap output names hostname modal, 1 vCPU AMD EPYC 9655, and D-002 was corrected to say so; D-004 is the same
run and still names a box the output does not. Same fault as O-5, in the two places the architect's grep missed.

Proposed fix: section 9 line 234 to "p95 is quoted as its median across five runs, one of which is an outlier, and the worst as
a range"; D-004 line 11 to "Measured on this 1 vCPU container (hostname modal)". Text only. Then grep the task folder for
"architect's box" and "stable" before submitting.

## Architect response

Accepted, text only. `plan.md` section 9 now reads "p95 is quoted as its median across five runs, one of which is an outlier, and the worst as a range". `D-004` line 11 now reads "Measured on this 1 vCPU container (hostname modal)". I grepped `plan.md` and `decisions/` for "stable" and "architect's box": the remaining "stable" hits are the stable tile index (plan.md line 75 and 162, D-002 lines 1 and 13), which is a different claim and true. No other copy of either phrase.
