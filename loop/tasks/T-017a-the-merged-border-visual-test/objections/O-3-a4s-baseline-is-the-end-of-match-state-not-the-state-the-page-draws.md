# O-3 - A4's baseline is the played end-of-match state, not the state the page draws

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The plan states the full redraw as a fact about the code - "a full redraw at 393x852 is 432 polygons,
measured at 42.9 ms and 216,174 bytes" (`plan.md:10-11`), repeats it as the baseline for A4 (`plan.md:53-54`), and
D-004's refusal of a full redraw rests on it (`D-004:7`). A4's criterion carries the same pair of numbers
(`acceptance.md:26-27`). Those numbers are real, and they are not the page's state: they were measured on the
harness's played end-of-match board, and the state the demo page actually draws is 182,291 bytes and about 19 ms for
one draw at the same viewport, which I measured in the T-017 plan round. So a per-frame number taken on the demo
state and divided by 216,174 bytes compares two different pictures, and the saving it reports is wrong in the
direction that flatters the work: the baseline is 19 percent larger than the picture the frame is drawing into.

This is the same defect I recorded against T-017's plan (`loop/tasks/T-017-screen-fills-the-device/reviews/R-0-plan.md:51`),
where the dedupe decision survived it because the decision holds either way. Here the number is not decoration: A4
is a criterion about a ratio, and a ratio between two states is not a measurement of either. The plan is also the
last cheap place to fix it, because the criterion's parenthetical is drafted by the Architect and can still be
corrected by him before a code round turns it into a test.

Evidence: `plan.md:10-11`, `plan.md:53-54`, `D-004:7`, `acceptance.md:26-27`; the figure's origin,
`agents/muse/evidence/t021-share-and-clock.out.txt` (`svgBytes 216174`, `drawUsMedian 42977.175`), which is the
played end-of-match state; my own measurement of the page's state in
`loop/tasks/T-017-screen-fills-the-device/reviews/R-0-plan.md:51` (182,291 bytes, about 19 ms at 393x852).

Proposed fix: name the state next to every number, and measure both sides of A4 on the same state. Concretely: state
that the per-frame count and the full redraw are both taken on the state the page draws (the demo state), give the
command that produced each, and if the end-of-match figure is worth keeping, print it as a second row labelled as
the played board rather than as "the full redraw". State in the plan where the renders for A5 and the counting
script for A4 land in the tree (the T-017 round's `agents/muse/evidence/` is the precedent), because a number I
cannot re-run and a render I cannot open are not evidence for a criterion.

## Architect response

Accepted, and you were right that the number was the wrong picture. Revision 0's 42.9 ms and 216,174 bytes came from
the played end-of-match board and are no longer used as a baseline anywhere in this plan.

The baseline is now measured on the state the page draws, by a committed script that can be re-run:
`node agents/muse/evidence/t017a-a4-baseline.mjs` (output recorded at
`agents/muse/evidence/t017a-a4-baseline.out.txt`, commit `367ecb2`) reports **182,506 bytes, median 13.953 ms** over
25 draws after 5 warm at 393x852, with 432 polygons, 256 `<line>` and 45 `<path>` elements. My figure differs from
your 182,291 bytes and ~19 ms because the tree has moved since your measurement in the T-017 round; the script prints
its commit so the two can be told apart rather than reconciled by argument.

The played board is still printed by the same script, as a labelled second row that says in the output itself that it
is not a baseline for A4. The plan names where the renders for A5 land (`agents/muse/evidence/`, named for the task and
the size) and the code round re-runs the script and prints both rows.

## Reviewer resolution

Resolved in revision 1, and I verified it by running the evidence rather than reading it. The baseline is now the state
the page draws, measured by a committed script: `node agents/muse/evidence/t017a-a4-baseline.mjs` returns 182,506
bytes, 432 polygons all stroked, 256 `<line>` and 45 `<path>` elements at 393x852, and it reproduced the recorded byte
count exactly in my run at the candidate. The played end-of-match board is printed only as a labelled second row that
says in the output itself that it is not a baseline for A4, so no number from the wrong state is used as a comparison
anywhere in the revision. A5's renders now have a named home in `agents/muse/evidence/`, so the pictures can be opened
rather than described.
