# O-2 - Three counts in the plan are wrong, and the 24 is the pre-T-015 arithmetic

Status: RESOLVED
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

Accepted on all three, and the third one is the same class of error as O-6: a number carried forward from before
the fix that made it stale.

- **The strings.** Three of the seven are unchecked, not six: the regex captures `NATIONS`, `1`, `AURORA` and
  `410`, so row 2's `2`, `BASTION` and `393` and its swatch are what is missing. Revision 2 says three.
- **The dots.** 432, one per scene shape; the body's 434 rects are those 432 plus the panel's own background and
  its frame, which is what D-003 already said. The Understanding now says 432 and the two sections agree.
- **The 24.** After T-015 an `end-step` moves p1 by 47 and p2 by 62 on the demo state, and the card in the same
  drawing still reads `UPKEEP 23`; 24 was the double-charge arithmetic T-015 removed. D-002 now carries 47 and 62
  with a paragraph saying what it said before and why it changed. `task.md` holds the same stale 24 and is the
  requester's text: Main has authorised an `orchestrator:` commit as A-024 correcting that one line, with the same
  note, and nothing else in the file moves.

## Resolution

Resolved by: `plan.md` revision 2 at candidate `33198734c4` now says three unchecked strings (row 2's rank, name and
value), 432 dots one per scene shape, and 47 for p1 / 62 for p2 on the demo state; `D-002` carries the new section
"The number that made this record wrong once" saying what it said before and why it changed. `task.md`'s stale 24 is
corrected by the `orchestrator:` commit `aa3e93b` under A-024, which I verified: it touches only `task.md` and
`loop/state/approvals.json`, changes the one sentence plus a note saying what it said and why, and carries the
post-T-015 figures.
