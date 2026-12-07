# O-3 - A4's baseline is the played end-of-match state, not the state the page draws

Status: OPEN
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
