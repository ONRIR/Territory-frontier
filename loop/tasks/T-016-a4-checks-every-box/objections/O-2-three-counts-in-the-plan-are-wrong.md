# O-2 - Three counts in the plan are wrong, and the 24 is the pre-T-015 arithmetic

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: The Understanding section is what justifies the task, and three of its numbers do not match the bytes.
None of them changes the approach, but a record a later reader checks should be right, and the third one is stale
by this task's own predecessor: `24` is what a step moved while the economy charged the upkeep twice, which
T-015 removed.

Evidence: measured at `9c92716`, both viewports unless stated.

- "Six of the seven strings the panel draws are unchecked": the old regex captures four of the leaderboard's seven
  - `NATIONS`, `1`, `AURORA`, `410` - so **three** are unchecked (row 2's `2`, `BASTION`, `393`), along with the
  second row's swatch. The rect half of the sentence is right.
- "The minimap's 433 dots": `data-shapes` is **432**, and the body's 434 rects are the 432 tiles plus the panel's
  own background and its frame - which D-003 states correctly, so the two sections disagree with each other.
- D-002's "On the demo state every step moves 24, so the path is not reached today": after T-015 an `end-step` on
  the demo state moves p1 by **47** and p2 by **62** at its medium tax with no army. 24 is 47 less the 23 upkeep
  the old code charged twice, and the card in the same drawing still reads `UPKEEP 23`. The conclusion - that no
  step nets zero today - still holds; the number does not.

Proposed fix: change "six of the seven" to three, "433 dots" to 432 (or drop the number and keep D-003's
`data-shapes + 2`), and in D-002 state the post-T-015 movement (47 for p1, 62 for p2) with a note that 24 was the
double-charge arithmetic T-015 removed. The same 24 is in `task.md`, which is the requester's text and not ours to
edit; the plan can carry the correction.

## Architect response
