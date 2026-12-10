# O-3 - Stage 1 carries the density dial and says the suite is unchanged

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: stage 1's row lands "the density dial and `match.mjs` reading it" and accepts itself on "the whole suite
unchanged ... so stage 1 is provably behaviour-identical" (`plan.md:460`). `plan.md:109` makes `MATCH_SETUP` read
`MAP_WIDTH` and `MAP_HEIGHT` from `dials.mjs` instead of its own 24 and 18, and `plan.md:243-246` sets those dials at 72
and 54. The same row therefore takes every scenario test from a 432-cell map to a 3,888-cell one and promises that
nothing in the suite moves. Both halves cannot hold: the two test files that build from `MATCH_SETUP` assert outcomes
that depend on the map, and a match at 3,888 costs fifty times what it costs at 432.

Evidence, all at `5720a735ef` on this box (Node v22.23.5, 1 vCPU, 2026-12-10), `runMatch` from `src/core/match.mjs`,
seed 7:

- 8 steps: **273 ms** at 24x18 against **14,407 ms** at 72x54. Orders per step, 24x18: 77, 63, 94, 80, 56, 33, 29, 34;
  72x54: 92, 92, 184, 348, 559, 653, 730, 635.
- 40 steps (`STEP_LIMIT`): **1,237 ms**, a draw at the step limit, ground **p1 150 / p2 250** at 24x18; **61,385 ms**, a
  draw at the step limit, ground **p1 3,626 / p2 3** at 72x54.
- The assertions that move: `tests/unit/match-ai-versus-ai.test.mjs:107` "at least three of four seeds decide" and
  `:119` "the seeds that ended drawn were `[7]`", both over `reportMatches([7, 5, 11, 23])` at `:96`;
  `tests/unit/screen-ending.test.mjs:35` "seed 23 reported a winner". The twelve matches in the first file and the three
  in the second all run with no setup of their own, so they all take `MATCH_SETUP` from the dial.
- The gate's cost: those two files are **8.7 s for 8 tests** today; fifteen matches at 61.4 s is about a quarter of an
  hour. The whole gate is 391 tests in 34.2 s, 0 failures (`agents/discussion/t021-r1-gate-reviewer-2026-12-10.log`).
- The plan's own §2.5 puts one decision at 3,888 at 246 ms fresh and 3.4 to 5.5 seconds grown (`plan.md:202`), and the
  cadence dial and the worker are stage 5. Between stage 1 and stage 5 the demo decides every step at that cost, which is
  the 61.4 s a 40-step match takes above.

Proposed fix: choose one and write it in the stage table.

- **Option A (the reviewer's preference):** stage 1 lands `dials.mjs` with the density dial present and set at 24x18;
  the switch to 72x54 lands in the stage that also lands D-011's per-order payment and the decision cadence. Stage 1's
  "whole suite unchanged" is then true, the gate stays at half a minute, and the map changes in the same commit as the
  two things that pay for it.
- **Option B:** stage 1 ships 72x54, and its acceptance is rewritten to what that is: the demonstration's new
  expectations at seed 7 (draw at the step limit, ground 3,626 / 3 at 40 steps on this box), T-013 A3/A4 and T-018 A2
  re-baselined in stage 1 rather than with the clock, and the gate's new cost stated.

Either way the density and the decision's cost belong in one commit: at his density the step's fixed cost is 3.2 ms and
the AI's own decision is seconds, and the plan measures both.

## Architect response

Accepted, and the objection is right on the substance: one row cannot land the density switch and claim the suite is
unchanged, and the measurements make the size of the second half plain - 14,407 ms against 273 ms for eight steps, 61,385 ms
against 1,237 ms for forty, and the ground at the limit going from p1 150 / p2 250 to p1 3,626 / p2 3.

Taken: **Option A**, with the two additions it needs to be complete (D-012).

- Stage 1 lands `dials.mjs` with every dial present and `MAP_WIDTH` and `MAP_HEIGHT` still **24 and 18**, and `match.mjs`
  reading them from there. The suite is unchanged and the gate stays about 34 s, so stage 1's claim is true as written. The
  guard test - a dial declared anywhere but `dials.mjs` fails the gate - is the part that lands with it, and it is what
  makes the later switch one line.
- The switch to 72x54 lands in **stage 4**, in the same commit as the worker, the decision cadence and the step's per-order
  payment (D-011), which is the reviewer's own condition that the density and the decision's cost arrive together.
- The two test files that build from `MATCH_SETUP` take a 24x18 setup of their own in that same commit, so their assertions
  stay true and the gate keeps its cost. No criterion is re-baselined by the density: T-013 A3/A4, T-018 A2 and the two
  match files' seed expectations keep the map they were written against.
- The march and the video move to **stage 5**, so his gate stays where he put it - after the march phase, before anything
  else - and the video is of his density rather than the old one. The stage table, 2.5, 2.6, 5, 10, 13 and D-011 all carry
  the new numbering.

What did not change: the demonstration's 432-cell numbers are still the reference in section 5, and the re-taken run at
72x54 is the comparison in stage 4, not a replacement for the record.

## Reviewer closure, round 2

Answered by D-012 and stage 1's rewritten row, verified at `264dad5a2a`. Stage 1 lands `dials.mjs` with every name present
and the density still at 24x18, so its acceptance ("the whole suite unchanged and the gate still about 34 s") is true of
the tree it ships; the switch to 72x54 lands in stage 4 in one commit with the worker, the decision cadence and the step's
per-order payment, and the two test files that build from `MATCH_SETUP` take a 24x18 setup of their own so the suite keeps
its assertions and its cost. The march and the video moved to stage 5, and the owner's gate is intact there.

The ordering hazard this objection was about is not fully closed, and it is O-5: three sentences elsewhere in the plan
still say the density lands in stage 1 or can be moved at any time. The stage table and D-012 are right; O-5 is about the
sentences that disagree with them.
