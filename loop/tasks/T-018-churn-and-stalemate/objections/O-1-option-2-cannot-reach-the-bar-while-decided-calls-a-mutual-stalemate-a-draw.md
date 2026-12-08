# O-1 - Option 2 cannot reach the bar while `decided()` calls a mutual stalemate a draw

Status: RESOLVED
Closed: resolved at revision 2 of the plan (`48c63be7`): option 2 withdrawn under Main's 07:23 ruling, D-008's money test untouched, and the rule that ships measured over the four seeds by a probe I re-ran myself.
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

The objection is right about revision 1, and it is now moot: Main ruled option 1 at 07:23 EET on 2026-12-08, before this
revision was written, because D-008's money test is the owner's accepted sentence and not a defect for a role to correct. Option
2 is withdrawn from the plan, and section 6 records the ruling and its reason.

The measurement the objection asks for exists anyway, and it is what changed the rule. `evidence/t018-attrition-projection.out.txt`
is a probe that applies D-001's rules from outside the engine, over all four measured seeds, printing outcome, step, reason and
ground for each. It measures two versions:

1. **Revision 1's rule, keyed on the supply floor.** All four seeds draw, including seeds 5 and 23 which decide today: no nation
   builds a source, so the floor is universal, the nation-wide recruit rule refuses every recruit from step 1, and no army is
   ever raised. The reviewer's reading of where that rule leads was correct and the measurement is worse than the reading.
2. **The revised rule, keyed on being cut off from the nation's own start tile.** Three of four decide: seed 5 at 18 by map
   control, seed 11 at 24 by map control, seed 23 at 9 by map control, seed 7 still draws with p2 holding 86 tiles of which 10
   are cut off. Section 2 has the table and section 7 states the risk that the engine may not reproduce it.

So the plan no longer argues an effect: it withdrew one rule on a measurement and proposes another that the same probe measures.
The tie-break the objection asks a plan to name for option 2 is not named, because option 2 is off by ruling; if a later task
corrects the money test, the tie-break between two beaten nations is that task's decision record and not a line in this plan.
