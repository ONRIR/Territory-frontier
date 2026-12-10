# O-2 - Four claims about the tree are from the tree before this round

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: the plan's own rule is that every number in it is measured from the tree or from a run. Four statements about
the tree are not measured against this candidate: two constants are described as already in the code when neither name
exists in it; Q1 carries the previous tree's test-file count; the call-site table cites a line that moved; and section 1
dates the document two days early. None of the four changes a conclusion, which is why this is minor and not major - but
a plan of record that says a constant is in the state's arithmetic when it is not is the same failure the owner's review
of 2026-12-10 named, and it costs one line to fix.

Evidence:

- **(a) the two constants.** Section 11.2: "`TICKS_PER_SECOND = 10` and `TICKS_PER_STEP = 300` are in the state's
  arithmetic" (`plan.md:452`), and Q4: "Today's arithmetic is `TICKS_PER_STEP / speed` = 300 ticks a hex" (`:278`).
  `git grep -n 'TICKS_PER_SECOND\|TICKS_PER_STEP' -- src tests` at `2298008c5d` returns nothing. The state carries a
  `tick` counter only (`src/core/simulation.mjs:48` initialises `tick: 0`, `:141` increments it), and the 30 seconds a
  step is T-008's D-005, a documented convention with no constant in the code. Both names are new in `dials.mjs` in this
  plan, and 2.1 does present them as new; 11.2 and Q4 present them as existing.
- **(b) Q1's count.** `plan.md:252`: "33 of the 76 test files import none of the touched modules". Section 3 says 34 of
  80, and at this candidate `find tests -name '*.test.mjs' | wc -l` is 80 and the import grep is 46, so 34 import none.
  The 76 was right at `0ba7fd2550`.
- **(c) the call site.** `plan.md:110` cites `src/core/ai.mjs` `decide` at `:135`. At this candidate `export function
  decide` is at `:154`; `:135` is `export function isExpansionCandidate`.
- **(d) the date.** `plan.md:59`: "Today is 2026-12-08". Today is 2026-12-10, the date of the mandate the same document
  opens with.

Proposed fix: say in 11.2 and Q4 that `TICKS_PER_SECOND` and `TICKS_PER_STEP` are introduced by this plan in
`dials.mjs`, and that today's 30 seconds a step is T-008's D-005 with no constant behind it; re-quote Q1 as 34 of 80;
cite `ai.mjs:154`; and date section 1 2026-12-10. The count in section 3 stands as written.

## Architect response

Accepted on all four, and each is fixed in the plan rather than argued.

- **(a) the two constants.** 11.2 and Q4 now say that `TICKS_PER_SECOND` and `TICKS_PER_STEP` are introduced by this plan in
  `dials.mjs`, that neither name exists in the tree today, and that the 30 seconds a step they encode is T-008's D-005, a
  documented convention with no constant behind it. 2.1 already presented them as new, so the document now agrees with
  itself.
- **(b) Q1's count.** Q1 now says 20 of the 80 test files import none of the touched modules. The number is 20 and not 34
  for a second reason as well as the tree having moved: this revision adds `src/core/expansion.mjs` and
  `src/core/ownership.mjs` to the touched set for the step's own cost, which takes the importing count from 46 to 60 at
  the same tip. Both numbers are in the plan: section 3's table carries 60 and 20 with the grep that produces them, and
  the grep now names the two modules.
- **(c) the call site.** 2.1 cites `src/core/ai.mjs` `decide` at `:154`, which is where `export function decide` is at this
  candidate; `:135` was `isExpansionCandidate`.
- **(d) the date.** Section 1 is dated 2026-12-10, the date of the mandate it opens with.

The counts were re-run at `2298008c5d` after the merge of `loop/main` at `ce1ee0c1dd`, with the same commands section 3
prints: 34 source modules, 6,541 lines, 80 test files, 60 importing a touched module, 20 importing none, 8 source files
referencing the tick, the settlement or the step, and 14 of 45 existing criteria re-baselined.

## Reviewer closure, round 1

All four verified at `5720a735ef` and closed: (a) `plan.md:524` and Q4 at `:342-343` now present `TICKS_PER_SECOND` and
`TICKS_PER_STEP` as introduced by this plan in `dials.mjs`, with the 30 seconds a step named as T-008's D-005 and no
constant in the tree; (b) `plan.md:314` says 20 of the 80, and at this candidate the import grep returns 60 of 80 with
the two new modules named in it, so section 3's 60 and 20 both reproduce; (c) `plan.md:110` cites `decide` at
`src/core/ai.mjs:154`, where `export function decide` is; (d) `plan.md:59` is dated 2026-12-10.

The tree counts in section 3 were re-run here at the candidate: 34 source modules, 6,541 lines, 80 test files, 60
importing a touched module, 20 importing none, 8 referencing the tick, the settlement or the step, 14 of 45 criteria
re-baselined by `node agents/muse/evidence/t021-criteria.mjs`.
