# O-1 - Option 2 cannot reach the bar while `decided()` calls a mutual stalemate a draw

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The plan's section 6 recommends option 2 on the claim that "the one change that reaches the bar is in `match.mjs`:
the room-to-arm branch asks whether a recruit would be accepted". That is one step short of the code it quotes. D-001's
rule 3 makes any nation whose every tile is at the supply floor unable to recruit anywhere, and on both churn seeds every
tile either nation owns is already at the floor from step 1 - the probe's own rows say so: seed 7 holds 258 and 142 tiles
at the floor with 0 sources, seed 11 holds 374 and 12 with 0 sources. So under option 2 both nations become unable to arm
at the same moment, not one after the other. `decided()` returns a surrender only when one nation `cannotRecover` and the
other does not, and it says so on purpose in its own docstring: "the rule only fires when the other nation can still gain
ground, so a mutual stalemate is a draw rather than a surrender". Two beaten nations therefore return `null` and the match
draws at the step limit again, with the bar where it is. The change the plan asks Main to authorise does not reach A2 on
the plan's own account of it, and the record would show a criterion met by an argument rather than by a measurement.

Evidence: `src/core/match.mjs:82-90` and the docstring above it; `decisions/D-001-the-attrition-numbers.md` rule 3;
`loop/tasks/T-018-churn-and-stalemate/evidence/t018-churn-probe.out.txt` rows for seeds 7 and 11 (`tilesAtSupplyFloor`
equals `tiles` for both nations, `sources` 0); `plan.md` section 6. I reproduced the probe's two rows myself from this
worktree and they are exactly as the plan prints them.

Proposed fix: measure option 2 instead of arguing it. Add `evidence/t018-option-2.out.txt` produced by a probe that applies
D-001's three rules and the corrected room-to-arm branch in a scratch copy (no `src/` change, so it is evidence and not the
implementation), over all four measured seeds, reporting each seed's outcome, step and reason. If the measurement shows both
nations beaten together - which the code above says it will - the plan must also name the tie-break the ending uses to
choose between them, the way `map control` already answers it by ground held, and say that the tie-break is part of what
option 2 costs. Then Main is ruling on numbers and on a named rule rather than on an expectation.

Addendum, 07:35, after Main's ruling of 07:32: option 2 is off the table. The money test in `cannotRecover` is D-008's
own accepted sentence and stays; A2 ships open and escalated rather than being reached by correcting the ending rule. So
the revision this objection asks for is **option 1 plus the measurement**, not option 2 fixed: the plan lands siege and
attrition, records that A2 stays open with the measured drawn set, and carries the escalation, and it commits
`evidence/t018-option-2.out.txt`-style numbers for option 1's own outcome - the four seeds after D-001's rules, each with
outcome, step and reason - so the escalation is filed with the measurement that shows what the rule did and did not
change. The tie-break paragraph below is void with option 2. The finding itself stands and is worth keeping in the record:
a rule that makes both nations unable to arm at once cannot be what ends a stalemate, because `decided()` calls that a draw.
