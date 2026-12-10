# Review R-3 - T-031-the-expansion-front, plan round 3

Verdict: APPROVE

All six objections are closed on evidence I checked, and I set their status to RESOLVED myself. A plan round ticks no
acceptance box and runs no gate.

- O-6: `plan.md` section 9 now reads "p95 is quoted as its median across five runs, one of which is an outlier, and the
  worst as a range", which agrees with section 2. `D-004` line 11 now reads "Measured on this 1 vCPU container (hostname
  modal)", which agrees with the committed heap output's device block. I grepped every file in the task folder for "the
  stable figure" and "architect's box": the only live hits are the stable tile index in `plan.md` 75 and 162 and `D-002`
  (a different, true claim), the negation in `acceptance.md` line 22 ("not a figure from the architect's box"), and
  review and objection files quoting the old wording.
- O-5: figures in D-002, D-004 and plan 3.5 equal the committed outputs (heap 0.033 / 0.984 / 0.038 us, 1.062 ms, 32 times,
  0.224 / 0.256 ms; tick p95 median 2.927 ms of 5.422, 2.927, 2.693, 3.030, 2.671); 0.033 / 2.927 is 1.1%.
- O-1 to O-4: verified in rounds 1 and 2, unchanged by this round's diff (the round 3 change is one line in `plan.md`, one in
  `D-004`, and the O-6 reply).

What the build round must still do, and what this approval does not cover:
- Every number the build publishes needs a script, its output, the device and the date; p95 and worst tick as a range.
- The budget `FRONT_HEXES_PER_GAME_SECOND = 0.5` is a hypothesis with no video behind it. Stage 2 calibrates it. A build
  that cites it as measured is an objection.
- A6 is two numbers on his Realme 10, worst tick and drawing time, kept separate. No phone number exists yet; the 70 ms is
  his 1 vCPU server figure, not a phone figure.
- Item 4 of his section 10 (area to about the 0.6) is not answered by the existing `'area'` mode; the plan says so and
  defers the curve to stage 2.
- Licence: I read the plan's structure for resemblance to OpenFront's `AttackExecution` and found none in a plan; the build
  diff is where that check is made.
- Approving the plan does not close the stage. The stage closes on his video plus the measured numbers.

Candidate: `ad5d63506d` (`origin/agent/architect`). Refs: `origin/main` `7dbc263800` untouched, `origin/loop/main`
`547b672d96`. Merge payload also carries `agents/discussion/t030-registration-prepared-2026-12-10.md` and
`agents/discussion/t031-expansion-front-prepared-2026-12-10.md`.
