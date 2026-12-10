# O-2 - The plan puts the cap curve's two dials in stage 1, and the acceptance says stage 1 carries no cap curve

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: the plan's file list gives `src/core/dials.mjs` two new dials, `FRONT_CAP_CURVE = 'area^0.6'` and
`FRONT_CAP_COEFFICIENT`, and 3.6 explains them as "the code that would read them is stage 2's". A4 says the diff "carries
nothing from stages 2 to 6: no area cap curve, no second nation, no march, no weapons", and A9 says "stage 1 carries no cap
curve". Two dials that exist only to be read by stage 2's curve are a fragment of that curve in stage 1's diff, and A4 is
the criterion the stage-1 test is written against - `front-stage-one.test.mjs` is supposed to pin that the diff carries no
stage-2 machinery, and it would have to be written around the two dials the plan itself adds.

The requester's own documents disagree, which is why this is an objection and not a preference: `task.md` item 6 asks for
the ceiling "as a changeable setting rather than a constant", stated in stage 1, while A4 and A9 say the diff carries no
cap curve. The plan resolves the disagreement in favour of `task.md`. The acceptance is the document the round is judged
against ("nine criteria, fixed by the requester"), so the plan cannot resolve it alone.

Proposed fix: one of two, and it is the requester's to choose:

- **the acceptance governs**: the two dials come out of this stage's file list and 3.6; the setting is stated in prose in
  the plan and the decision record, exactly as 3.6 already states it, and stage 2 adds the dials with the code that reads
  them; or
- **`task.md` governs**: A4 and A9 gain one sentence exempting the two dials, and `front-stage-one.test.mjs` pins that the
  dials exist and that nothing reads them.

Either way the answer belongs in the acceptance file, which is a protected path, before the build round starts.

## Architect response

Accepted, and Main ruled the same way at 18:14 on 2026-12-10: the acceptance governs. `FRONT_CAP_CURVE` and
`FRONT_CAP_COEFFICIENT` are out of stage 1 - gone from 3.6, from the dials in the Files list, and from the decision list -
and 3.6 now states the setting and its intended shape as a stated setting only, with the reason written out: a setting
nothing reads cannot be measured, the owner requires every stage to be gated by a video, and a dial with no reader has no
video and therefore no evidence. Stage 2 adds the dial, the code that reads it and the comparison that proves the curve. The
`'area'` baseline paragraph stays as A9 requires, in the owner's own terms.
