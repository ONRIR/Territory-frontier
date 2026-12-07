# D-002 - The fixture is a column pattern, not a checkerboard

Status: ACCEPTED - T-006-label-overlap reached DONE at candidate eb7a6d21, gate PASS (pass=124 fail=0, `loop/tasks/T-006-label-overlap/gate/gate-r1-main.log`)

The fixture has to put two nations' acceptable boxes in the same place, which needs territories that
interleave. Two patterns were measured:

- **A checkerboard** - p1 on even `(q + r)`, p2 on odd. Measured: neither nation finds an acceptable
  three-column box at all, because the corners of the box land on tiles of mixed parity, so both
  labels fall back to the `flagged` placement and the guard is never consulted. A test written on a
  checkerboard would pass on the broken code by never reaching the rule.
- **Columns of two** - a period-4 pattern of `p2, p2, p1, p1` down the columns of a 14x9 grid. Each
  nation's band is wide enough to hold a three-column box and the two bands' boxes overlap. Measured
  on the code before the fix: both nations are labelled, `flagged` is 0, and the boxes overlap
  (`p2@6,5` and `p1@5,4`). With the fix, p1 moves to `5,3` and the boxes are disjoint.

The columns pattern is what the test builds, and the test asserts `flagged === 0` before it asserts
disjointness, so a fixture that degenerated into two fallback labels fails on the first assertion.
