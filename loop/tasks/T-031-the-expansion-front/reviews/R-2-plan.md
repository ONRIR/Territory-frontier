# Review R-2 - T-031-the-expansion-front, plan round 2

Verdict: REJECT

O-5's four edits are in and correct on the evidence: D-002 and D-004 figures equal the committed heap output (0.033 / 0.984 /
0.038 us, 1.062 ms, 32 times, 0.224 / 0.256 ms), plan 3.5 and D-004 quote the tick p95 2.927 ms, the share is stated as
1.1% of that p95, and section 2 says the first run is the outlier with the other four within 0.36 ms (2.671 to 3.030 is
0.359). O-1 to O-4 stay closed. No new measurement was taken; every cell was compared with the committed outputs.

Two leftovers remain, filed as O-6 (minor, text only): `plan.md` section 9 still calls p95 "the stable figure", and D-004
line 11 still says "the architect's box" for a run whose output names hostname modal. They are the same fault as O-5 in
places the fix missed, and a plan that contradicts its own section 2 should not carry into build. This is the last text pass.

Candidate: `327ad5d6ac` (`origin/agent/architect`). Refs: `origin/main` `7dbc263800` untouched, `origin/loop/main`
`fe9b02d888`. Plan round: no gate, no box ticked. Merge payload also carries
`agents/discussion/t030-registration-prepared-2026-12-10.md` and `t031-expansion-front-prepared-2026-12-10.md`.
