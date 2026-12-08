# Acceptance - T-020d-the-bench-that-separates-the-time

Fixed by the requester. Nobody but the orchestrator changes the words; a role ticks a box it verified.

Provenance: A1 and A2 are T-020c's A6 and A7, moved here verbatim apart from the label, on Main's grant of
2026-12-08 10:35 EET. A3 to A6 are T-020c's A9 to A12, reworded to be this task's report, the rollback, its
independence from the engine and its own completion condition. T-020c makes no speed claim; this task does.

## The measurement, moved from T-020c

- [ ] **A1 Decision time is measured separately from command application and drawing**, at **432, 4,000, 8,000 and
      16,000** cells, with the three figures reported as three figures - decision seconds, apply milliseconds, draw
      milliseconds - and the state shape (cells, nations, owned per nation) recorded beside each row. The measurement uses
      `scripts/bench/` (`decide1.mjs`, `tick.mjs`, `scene3.mjs`), and the report says **which defect each size buys**: at 432
      the failing build attempts and the repeated settlement work fall; at 4,096 and 8,000 the settlement cost falls,
      because it runs once per decision instead of about 4,955 times; at 16,000 the same change applies and **whether the
      size becomes playable is measured and reported, not promised**. **The measurement order is fixed and is not the
      report's to choose: a visible improvement at 4,096 and 8,000 first, then 16,000 re-measured**, with the sum of the
      two nations' decision calls compared against the recorded **158.2 s** baseline. **63.7 s and 94.5 s are measured
      values of two separate nations at 16,000 cells**, not estimates and not extrapolations, and a report that describes
      them as either is refused.
- [ ] **A2 Before and after are compared on fresh, matching cases.** Same seed, same claim prep, a fresh state per rep,
      ten reps or a GC-free run on the apply rows, and the same number of reps before and after. A comparison that reuses
      a state, or compares a three-rep row to a ten-rep row, is not accepted.

## The report this task owes

- [ ] **A3 The report separates rule correctness and determinism, feature completeness, performance under load, and
      record correctness**, and it states in its own words that the speed claim rests on this task's measurement and
      on nothing in T-020c, which proved the build lands and the refusal is correct and made no speed claim. No record
      says the engine or the AI is sound.
- [ ] **A4 The rollback is stated and true:** reverting the measurement's own commits restores today's behaviour, the
      bench scripts are the only files the measurement adds, nothing persisted needs migrating, and the report says
      openly that any order set, golden or fixture recorded after T-020c is not comparable to one recorded before it.
- [ ] **A5 The measurement moves no rule.** No source file under `src/` changes for this task: the bench measures the
      code T-020c shipped, and a bench that has to change the thing it measures to measure it has measured nothing.
- [ ] **A6 This task is not complete because decision time fell.** T-020c's A2 (a build the AI issues lands) and A3
      (the refusal is correct, with its reason) are both ticked before this report is written, and the report names
      them as the reason a number here means anything. A report that shows only a faster decision, or a faster
      decision with the build count where it was, is refused.
