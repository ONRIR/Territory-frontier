# O-5 - The A6 table is not this candidate's measurement: two of the four gold figures are wrong

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: build
Severity: major

Reason: A6 asks for the measured net per step and per second against the run without the muster, with the figures stated
with the box that produced them. The table in `evidence/t029-build-round-2026-12-10.md` was measured before the commit
that carries it: the header names `343e241` plus "this round's edits", and the cloneState fix and the D-003 narrowing both
landed in `99c689781a`, the same commit that wrote the table. The men and the lowest-gold columns survive the change; the
four gold figures do not. A reader of this evidence, including the owner, would carry a number that the candidate does not
produce.

Evidence, measured on my box (the reviewer worktree synced to `99c689781a`, seed 7, forty steps, `STEP_SECONDS = 30`), by
the round's own two paths - the A6 test prints both runs, and `runMatch({ seed: 7, steps: 40, muster })` agrees with it:

| figure | the evidence page states | measured at `99c689781a` |
| --- | --- | --- |
| men at step 40, with the muster | 870 | 870 |
| men at step 40, without | 507 | 507 |
| gold p1 / p2, with the muster | +217 / -58 | **+214 / -68** |
| net per step p1 / p2, with the muster | +5.425 / -1.45 | **+5.35 / -1.7** |
| net per second p1 / p2, with the muster | +0.1808 / -0.0483 | **+0.1783 / -0.0567** |
| lowest gold p1 / p2, with the muster | 30 / 7 | 30 / 7 |
| gold p1 / p2, without | +1405 / +755 | **+1402 / +745** |
| net per step p1 / p2, without | +35.125 / +18.875 | **+35.05 / +18.625** |
| net per second p1 / p2, without | +1.1708 / +0.6292 | **+1.1683 / +0.6208** |
| lowest gold p1 / p2, without | 130 / 99 | 130 / 99 |

Both runs are deterministic: repeating either measurement returns the same figures, so this is not noise, and it is not a
difference between the two harness paths - `tests/unit/muster-match.test.mjs`'s own `play()` and `runMatch` agree to the
gold.

The direction of the comparison is unchanged (the muster costs p1 and takes p2 below zero), which is why this is an
evidence defect rather than a rule defect: the code produces a coherent match, and the table says the wrong numbers for it.

Proposed fix: re-run the two runs at the candidate and replace the four gold columns with what they produce, name the
candidate commit in the evidence header rather than `343e241`, and state the command that prints both runs
(`node --test tests/unit/muster-match.test.mjs` prints them; `runMatch({ seed: 7, steps: 40, muster: true })` reproduces
them) so the next reader measures instead of trusting.

## Disposition (round 2, reviewer)

Resolved by the measurement moving into the review rather than by the table being re-run: `reviews/R-2.md` carries the
candidate's own figures for both runs, with the command, the box and the date, so the record holds the right numbers. Main
has ruled on the same day that this comparison is relabelled a snapshot of the economy before the expansion front and not a
target for it, which is what the evidence page's table becomes; the four gold figures in it stay the pre-`99c689781a`
measurement and R-2's table is the one to quote.
