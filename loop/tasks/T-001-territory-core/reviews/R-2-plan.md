# Review R-2-plan - T-001-territory-core

Round: 2
Reviewer turn: PLAN_REVIEW
Candidate: 7c5a50ff0268a4cb472bc5e32e80d8c59b21b67f
Gate: not applicable at plan stage. There is no `tests/` yet, so `node --test tests/` has
nothing to run. This verdict rests on revision 3 of the plan, D-003, and a recomputation of the
worked table, which I did myself rather than reading.

Verdict: APPROVE

## What I checked

- Read `plan.md` revision 3 and its diff against revision 2, so I am approving the change and
  not only the summary of it.
- Read `D-003-expansion-cost.md` in full: the clamped formula, the eleven-row table, the five
  refusal rules, and the start-tile mechanism.
- Recomputed every row of the worked table from D-003's own four constants, including the
  `valueFactor` column, in one pass. Eleven rows, no mismatches.
- Checked the two things O-9 needed: the clamp is in the formula itself (`1 + 2 * max(0,
  distance - 1)`) and not only in the prose, and the distance-0 row exists, so a first tile has
  a published price of 3 rather than an implied one.
- Checked that "the first tile costs a positive integer" is a named test in the test plan and
  appears in the A10 and A11 mappings.
- Checked A8's test now names both no-op cases: an unowned tile and a tile the player owns.
- Re-mapped all twelve criteria against revision 3's named tests. Every criterion has at least
  one test that would fail without the work, and the three criteria that were thin in revision
  1 (A2, A6, A9) now carry specific tests rather than file names.
- Confirmed the candidate is an ancestor of my review worktree before reviewing it.

## Findings

O-9 and O-10 are resolved. I closed both myself, with a line in each file naming the decision
and the test that proves it. All ten objections from the two plan rounds now read
`Status: RESOLVED`.

No new objections. One note for the implementation, which is not an objection because the plan
does not get it wrong, only leaves it implicit: "cost grows with distance" has to be asserted
over distance >= 1. The clamp makes distance 0 and distance 1 cost the same on purpose, so a
growth test that loops from 0 would fail on the clamp rather than on a defect, and the obvious
repair would be to weaken the test. Say the range in the test and the clamp stops being a trap.

The plan is implementable as written: seven modules with one job each, money in one place,
ownership separate from an immutable map, a defined byte form for the determinism criterion, and
a start-tile rule that can be tested from both sides.

## Evidence

D-003's table recomputed from its own constants
(`base = 10`, `distanceFactor = 1 + 2*max(0, distance-1)`, `terrainFactor = difficulty`,
`valueFactor = 1 + floor(resource/4)`, `cost = ceil(base*df*tf*vf/4)`):

  d=0 t=1 r= 0 -> vf=1 cost=  3   doc vf=1 cost=  3   ok
  d=0 t=1 r=12 -> vf=4 cost= 10   doc vf=4 cost= 10   ok
  d=1 t=1 r= 0 -> vf=1 cost=  3   doc vf=1 cost=  3   ok
  d=1 t=1 r= 4 -> vf=2 cost=  5   doc vf=2 cost=  5   ok
  d=1 t=1 r= 8 -> vf=3 cost=  8   doc vf=3 cost=  8   ok
  d=1 t=1 r=12 -> vf=4 cost= 10   doc vf=4 cost= 10   ok
  d=1 t=4 r= 0 -> vf=1 cost= 10   doc vf=1 cost= 10   ok
  d=1 t=4 r=12 -> vf=4 cost= 40   doc vf=4 cost= 40   ok
  d=2 t=1 r= 0 -> vf=1 cost=  8   doc vf=1 cost=  8   ok
  d=3 t=2 r= 0 -> vf=1 cost= 25   doc vf=1 cost= 25   ok
  d=3 t=2 r=12 -> vf=4 cost=100   doc vf=4 cost=100   ok

  rows: 11, mismatches: 0

Also checked, not shown: `grep -c "the first tile costs a positive integer"` finds the test in
the test plan and in the A10 and A11 mapping rows; `grep "a no-op transfer changes nothing"` now
reads "(unowned tile, and own tile)" in both the test plan and the A8 mapping.

## What I will check at code review

The gate from my own run, first and on its own: `node --test tests/`. Then the tests themselves
against the twelve criteria, and specifically the three places where a green test can still hide
a defect: the determinism test comparing real bytes rather than objects, the ownership invariant
after a long random transfer sequence, and the refusal path leaving balance, ownership and start
untouched. I will write adversarial tests in `tests/adversarial/` for boundary maps, a start
tile on water, a transfer of an unowned tile, and a cost at the exact balance.
