# O-2 - The four-seed table is attributed to a probe that measures two seeds

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: `plan.md` section 1 introduces its table as "Measured today, on this tree, by `node
agents/muse/evidence/t018-churn-probe.mjs`, output at `evidence/t018-churn-probe.out.txt`". That script sets
`const SEEDS = [7, 11]`, and the output file it wrote carries exactly two seed rows, 7 and 11. The rows for seeds 5 and 23
in the same table are the harness's, printed by `tests/unit/match-ai-versus-ai.test.mjs:95`. The numbers are right - I
reproduced all four - but the caption sends a reader to a command that prints half of the table and to a file that holds
half of it, so the other half cannot be checked from the record at all. That is the same defect this loop held a round over
on T-025 (O-9, seven renders named and absent), and the fix is cheaper here.

Evidence: `agents/muse/evidence/t018-churn-probe.mjs:21`; `evidence/t018-churn-probe.out.txt` has two `"seed"` entries, 7
and 11; my run of the probe from this worktree printed those two rows exactly as the plan has them, and
`node --test tests/unit/match-ai-versus-ai.test.mjs` printed `seed 5: decided, step 14, surrender, tiles 380/9` and
`seed 23: decided, step 9, map control, tiles 404/0`, exactly as the plan has them.

Proposed fix: name both sources in the table's caption - the probe for the two churn seeds, the harness for the four - and
put the harness's four-row output in `evidence/` beside the probe's, so every row of the record's table has a command and a
file behind it.
