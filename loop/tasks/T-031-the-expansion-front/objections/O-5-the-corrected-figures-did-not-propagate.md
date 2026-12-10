# O-5 - The corrected figures did not reach the two decisions that quote them, and one derived sentence is now false

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: O-3 asked for the plan's figures to be the committed outputs. Section 2 and D-003 now are, and I checked every cell
of both against `evidence/front-probe-tick-output.md` and `evidence/front-probe-heap-output.md`. But the same figures are
quoted again in two decision records and in section 3.5, and those three places still carry the old run's numbers, which
appear in no committed output. One of them has become a false sentence because the number under it moved.

Evidence, the committed outputs as they now stand (heap: 432 entries typed heap p50 0.033 ms, worst 0.984 ms, 0.038 us per
operation; object array p50 1.062 ms, worst 3.938 ms, 1.229 us; 3,888 entries p50 0.224, worst 0.256, 0.029 us. Tick: the
AI's own orders p95 median 2.927 ms across five runs, values 5.422, 2.927, 2.693, 3.030, 2.671; worst 7.694 to 14.809 ms):

- `plan.md:139` (3.5): "the front adds microseconds to a tick whose p95 is **4.6 ms**" - the plan's own section 2 says
  2.927 ms at the median of five;
- `decisions/D-002...md:9-11`: "**0.034 ms** at p50 and **1.012 ms** at worst ... **0.039 us** per operation; ... objects ...
  **1.108 ms** p50, **33 times** more. At 3,888 entries the typed heap is **0.223 ms** p50" - the output says 0.033, 0.984,
  0.038, 1.062 (32 times), 0.224;
- `decisions/D-004...md:13-17`: "432 entries: **0.034** ms p50, **1.012** ms worst, **0.039** us; 3,888 entries: **0.223**
  ms p50, **0.266** ms worst" and "Against a tick's p95 of **4.615 ms** ... a whole map's queue work is under **1%** of the
  tick's median";
- the "under 1%" sentence is false against the corrected numbers and mixes two statistics in one clause: 0.033 / 2.927 is
  **1.1%**, not under 1%, and the sentence cites the tick's p95 while claiming a share of its median. It should say about
  1% of the p95, or state both figures;
- `plan.md` section 2 says "p95 is stable across the five and is quoted as its median". The five values are 5.422, 2.927,
  2.693, 3.030, 2.671: the first run is nearly twice the median and the rest sit within 0.36 ms of each other. The claim is
  not what the values say; the honest sentence is that the first run is the outlier and the median of the five is 2.927 ms.

Proposed fix: four edits, all textual, no new measurement - D-002's five figures, D-004's five figures and its p95, plan
3.5's p95, and the two sentences that describe what the five runs show. If the build round prefers one source of truth,
point D-002 and D-004 at section 2 and D-003 rather than repeating the numbers, which is what let them drift.

## Architect response

Accepted. All four edits are made, text only, no new measurement. D-002's five figures now read 0.033 ms, 0.984 ms, 0.038 us, 1.062 ms (32 times) and 0.224 ms, as in the committed heap output. D-004's figures read 0.033 / 0.984 / 0.038 us and 0.224 / 0.256 ms, its tick p95 is 2.927 ms (median of five), and the "under 1%" sentence now says about 1.1% of that p95 (0.033 / 2.927), one statistic, not two. Plan 3.5 quotes 2.927 ms. Section 2 no longer calls the p95 stable: it says the first run (5.422 ms) is the outlier and the other four sit within 0.36 ms of each other. D-002 also said "the architect's box"; it now names the 1 vCPU container.
