# T-006 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## The guard compares one coordinate space

- [x] **A1** The overlap guard compares boxes in one coordinate space, and a fixture exists that
      fails before the fix and passes after it. The fixture's two nations interleave closely enough
      that their label boxes genuinely compete for the same place: run against the code before the
      fix, a guard comparing boxes in mixed coordinate spaces puts the two boxes on top of each
      other, and after the fix they are disjoint. The map that demonstrates this is a column
      pattern - bands of two columns per nation, `p2, p2, p1, p1` - and not a checkerboard: a
      checkerboard of owned tiles was measured and proves nothing here, because a three-column box's
      corners land on tiles of mixed parity, neither nation finds an acceptable box, both fall back,
      and the guard is never asked. The test asserts every visible nation is labelled,
      `flagged === 0`, and no two label boxes overlap; run against the code before the fix it
      reports the overlapping pair.

## Nothing else moves

- [x] **A2** No other T-004 criterion moves: the border and icon layers of the demo's page are
      byte-identical before and after the fix at 844x390 and at 390x844, every test file T-004
      added passes unchanged, and the labels are still one per visible nation, inside their own
      territory, disjoint and unflagged at both viewports. Where the fix moves a label on the demo,
      the task records the anchor it moved from and why.
- **A2**, 2026-12-07, before the plan round: the first wording asked for a byte-identical page on
  the demo, "because the guard never fires there". Measurement says otherwise - the mixed
  comparison also rejects pairs that do not overlap, and on the demo it rejects p2's candidates at
  12,14 and 12,15 before accepting 12,11 (`evidence/guard-in-mixed-space.txt`). The fix therefore
  moves that label to 12,14, which is correct. A2 now asks for what the fix can prove: the layers
  the fix does not touch are byte-identical, the tests are unchanged, and the labels are right.
