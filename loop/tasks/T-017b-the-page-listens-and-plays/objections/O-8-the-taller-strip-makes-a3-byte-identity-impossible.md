# O-8 - the taller strip moves the drawing, so A3's byte-identity and the plan's inertness check cannot both hold

Status: OPEN
Raised by: reviewer
Round: 3
Target: plan
Severity: major

Reason: D-001 takes the taller strip, and a taller strip is a layout change: it is drawn from the same state at the
same viewport as a different screen. A3 says that with the switch off "the page draws exactly the bytes it draws today
at the same state and viewport - byte for byte". It cannot, once the strip is 30 pixels taller, and the difference is
not the send control: the strip, the rail, the leaderboard's y and the map frame all move.

The plan then asks for both halves of an impossible pair. Its test 4 asserts (a) that the same state and viewport drawn
with `interaction: true` and `false` produce the same `svg` string, and (b) that with the switch off the string's
sha256 equals "the golden committed from this task's base commit at the same state and viewport, with the send
control's elements excluded by id". With the strip change in the tree, (a) holds and (b) fails, because excluding the
send control's elements by id does not exclude the strip's new height, the rail's lost 30 pixels or the moved map
frame. D-001 gives a third answer to the same question - "The goldens in step 3 are re-taken for the same reason" -
which contradicts the plan's own sentence and would leave the check unable to tell a leaked layout change from the
permitted one.

A5 is the same finding from the other side, and D-001 states it plainly: "The three routes below each cost something A5
as written forbids". A5 permits three differences - what the interaction produces, the send control, and the chips -
and the row the control needs is a layout change to the strip, the rail and the map frame that none of the three names.

Evidence: `acceptance.md` A3 and A5; `plan.md` step 3 and test 4; `decisions/D-001` "The cost, stated plainly" and
"Re-baselines this decision names"; `src/ui/layout.mjs:88, 233, 250, 269` (`ROW_H`, the portrait strip height, the
rail's box, the banded arrangement) and `:43, 122` (`SHARES.strip`).

`layoutHud` run by me at the three sizes with the strip at its new height, everything else as the file has it:

| viewport | strip | rail | leaderboard y | card / leaderboard / action bar / minimap / toast |
|---|---|---|---|---|
| 844x390 | 30 -> **60** | 250 -> **220** | 36 -> **66** | unchanged |
| 393x852 | 60 -> **90** | 488 -> **458** | 66 -> **96** | unchanged |
| 360x800 | 60 -> **90** | 453 -> **423** | 66 -> **96** | unchanged |

So the route is feasible and cheap - the rail pays in every band and nothing loses its contents - and it is still a
drawing change of five things at a fixed state and viewport: the strip's height, the rail's height, the rail's and the
leaderboard's y, and the map frame, which gives up 30 pixels of height in landscape.

Proposed fix: the requester amends the two criteria, because neither the architect nor the reviewer may edit
`acceptance.md`, and then the plan's test 4 is written to the amended words.

- A3: "A single switch disables the wiring. With it on and off the page draws the same bytes at the same state and
  viewport, and the drawing differs from the one at this task's base commit only in the send control and in the strip
  row it occupies - the strip's height, the rail's height, the rail's and the leaderboard's y and the map frame - which
  the test asserts as an exact, named diff and fails on anything else."
- A5's list of permitted differences gains "the send control's row in the action strip and the space it takes from the
  rail and the map frame".

With those words, test 4 becomes: the same `svg` string with the switch on and off, plus a diff against the base-commit
golden that must be exactly the five named fields and the send control's own elements. That is a check that still
catches a leaked drawing change, which the present wording cannot.
