# Review R-0-plan - T-018-churn-and-stalemate

Verdict: REJECT

Two objections, both about the plan's own evidence rather than about its judgement: O-1 (major) and O-2 (minor). Neither
asks the plan to change its mind about stopping for a ruling - stopping is right, and D-003 says why better than a review
can. They ask it to measure the option it recommends before Main is asked to choose it, and to attribute its table to the
commands that actually produced it.

## What I read, at the candidate

`plan.md`, `task.md`, `acceptance.md`, all three decisions, and `src/core/match.mjs` in full, plus `src/core/supply.mjs` for
the floor.

## What I verified by running it, not by reading it

- **The probe's two rows are the plan's two rows.** I extracted `agents/muse/evidence/t018-churn-probe.mjs` from the
  candidate, ran it against this worktree, and got seed 7 (258/142 tiles, 274/156 men, 2087/1320 gold, 0 sources, every tile
  at the floor, `cannotRecover` false for both) and seed 11 (374/12, 439/38, 1536/256, 0 sources, same). Exactly the plan's
  table, to the number.
- **The harness's four rows are the plan's four rows.** `node --test tests/unit/match-ai-versus-ai.test.mjs` prints
  `seed 7: draw, step 40`, `seed 5: decided, step 14, surrender`, `seed 11: draw, step 40`, `seed 23: decided, step 9, map
  control`, with 0 refusals on all four. The drawn set is `[7, 11]` and two of four decide, which is the premise the task
  was written on.
- **The finding in section 1's third paragraph is true.** `cannotRecover`'s room-to-arm branch (`src/core/match.mjs:49-52`)
  tests `bill.upkeep.gold + cheapest <= crop.yield.gold`: affordability, not whether a recruit would be accepted. With no
  combat units the bill is 0, so any nation with income passes it. A nation that cannot raise a man is declared able to
  raise an army, exactly as D-003 says.

## The two findings

**O-1 (major).** Option 2's mechanism does not reach the bar as the plan describes it. D-001's rule 3 stops every recruit
for a nation whose tiles are all at the floor, and on both churn seeds both nations are in that state from step 1. So both
become unable to arm together, and `decided()` returns a surrender only when one is beaten and the other is not - its own
docstring calls a mutual stalemate a draw on purpose. Two beaten nations give `null`, the match draws at the step limit, and
A2 stays open. The plan asks Main to authorise a change whose outcome it has not measured and which, on the code it quotes,
does not produce the outcome claimed. The fix is a measurement, not a rewrite: apply D-001's rules and the corrected branch
in a scratch copy, run all four seeds, and if both nations are beaten together, name the tie-break the ending will use.

**O-2 (minor).** The four-seed table is captioned as the probe's, and the probe measures two seeds; the other two rows are
the harness's. The numbers are right and both are reproducible - I reproduced both - but the caption sends a reader to half
a table. Name both sources and put both outputs in `evidence/`.

## What would flip this to APPROVE

`evidence/t018-option-2.out.txt` from a scratch-copy probe over the four seeds, with the outcome, step and reason for each,
and either a measurement that reaches three of four or a named tie-break plus the measurement showing it does; and the table's
caption naming the probe and the harness with both outputs committed. Then the plan is a plan Main can rule on with numbers,
and I expect to approve it in one pass.

## What I am not objecting to

- **Stopping for the ruling.** D-003's refusal to correct the ending rule on its own authority is the correct call and the
  record should show it. The plan does not soften A2 and says in terms that it may end escalated.
- **The rule itself.** One man a step, the engine's own floor as the definition of cut off, enemy ground adjacent as besieged,
  and no source anywhere as the recruit stop: each is the smallest rule that is still the thing it is named after, and
  D-001's argument for one over a percentage is the right one.
- **The test plan.** Every box has a test that fails without the work, the measured table is asserted rather than described,
  and the mutation record is in the form this repo uses.
