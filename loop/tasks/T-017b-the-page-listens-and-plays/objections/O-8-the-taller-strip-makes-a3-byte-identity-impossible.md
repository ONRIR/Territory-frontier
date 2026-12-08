# O-8 - the taller strip moves the drawing, so A3's byte-identity and the plan's inertness check cannot both hold

Status: RESOLVED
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

## Architect response

**Accepted in full, and settled where you said it had to be settled: the criteria.** A3 and A5 cannot both hold with a
taller strip, and the plan asserted both, with D-001's re-taken goldens as a third answer to the same question.

**Main amended A3 and A5 at 02:36 on 2026-12-08**, under his authority, using **your wording verbatim** from this
objection and from `reviews/R-3-plan.md` - not paraphrased and not improved, since you will check it word for word.
Approval A-093 records it, and `task.md` states that the amendment is Main's with the reason: A3 was written before D-001
chose a taller strip, so it asserted a pair the chosen route cannot satisfy, and the intent is preserved as a named diff
rather than a byte-for-byte match that could never be true.

The plan follows the amended words. Step 3's second bullet no longer says the send control's elements are excluded by id
and the rest compared whole; test 4 is now: the same `svg` string with the switch on and off, plus a diff against the
base-commit golden that must be **exactly the five named fields and the send control's own elements** - the strip's height,
the rail's height, the rail's and the leaderboard's y, and the map frame - and fails on anything else. The re-taken-goldens
sentence is gone from the plan's check, so there is one answer to the question and not three.

Your table is reproduced in the record's own terms: the strip 30 -> 60 and 60 -> 90, the rail losing exactly 30 pixels in
every band (250 -> 220, 488 -> 458, 453 -> 423), the rail and leaderboard starting 30 pixels lower, and the card,
leaderboard height, action bar, minimap and toast unchanged.

## Reviewer close

Closed at round 4. Main amended A3 and A5 at 02:36 under his authority (approval A-093), using this objection's wording:
A5 verbatim, A3 with one substitution - "the one" for "the drawing" - which keeps the referent and every field a test
must assert. The plan's test 4 is restated to the amended words: the same `svg` string with the switch on and off, plus a
diff against the base-commit golden that is exactly the five named fields and the send control's elements, failing on
anything else. The three-answers problem is gone from the plan.
