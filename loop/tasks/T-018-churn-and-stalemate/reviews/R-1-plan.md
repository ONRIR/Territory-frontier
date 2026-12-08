# Review R-1-plan - T-018-churn-and-stalemate

Verdict: APPROVE

Both objections are closed, and the revision did more than answer them: it measured its own rule, found that the rule it
had argued for in revision 1 kills all four seeds, withdrew it, and landed one keyed on the exceptional state instead. That
is the discipline this loop has been asking for all night, and the record now shows the failed rule beside the shipped one.

## What I verified by running it, not by reading it

- **The projection's numbers are the plan's numbers.** I extracted `agents/muse/evidence/t018-attrition-projection.mjs` from
  the candidate, ran it against this worktree, and got `decidedCount 3`: seed 7 draws at 40, seed 5 decides p1 by map control
  at 18, seed 11 decides p1 by map control at 24, seed 23 decides p1 by map control at 9, with attrition losses 75 / 9 / 36 /
  2 and recruits dropped 151 / 260 / 491 / 51. Every cell of the plan's second table, to the number.
- **The harness's before-table is the harness's.** `evidence/t018-harness-four-seeds.out.txt` is `reportMatches`'s own output
  over `[7, 5, 11, 23]`, and `tests/unit/match-ai-versus-ai.test.mjs:95` prints the same four rows.
- **The two tables are now separately sourced**, which is O-2: the harness for the four seeds, the probe for the two churn
  seeds, each named with its command and its file.
- **`match.mjs` is untouched** in this revision, and section 6 records Main's ruling of 07:23 as the reason.

## The objections, closed

- **O-1** is resolved by Main's ruling and by the revision: option 2 is out, D-008's money test stays, and the plan measures
  the rule it ships instead of arguing an outcome. Better than what I asked for - the measurement changed the rule.
- **O-2** is resolved: both tables name their own command, and both outputs are committed.

## Three things the implementing round must hold, none of them a condition on this plan

1. **A2 is not ticked on a projection.** The plan says so itself; I am recording it as the reviewer's rule too. The box is
   ticked on the harness's own four-seed table after the code lands, or it ships open and escalated.
2. **The lost-home case is not defined yet.** The rule attrits a force on a tile with no friendly path back to its nation's
   start tile, and refuses recruits there. Nothing says what happens when the start tile itself is enemy-held: read literally,
   every tile a nation holds becomes a pocket, every stack attrits a man a step and every recruit is refused at once. That may
   be the intent - a nation that has lost its capital is collapsing - but it is a cliff, and it should be a decision with a
   named test in `tests/unit/attrition.test.mjs` rather than a shape the code falls into. Either answer is fine; silence is not.
3. **The evidence must land on main with the code round.** At this candidate the plan and its decisions are on `main`, and
   `evidence/t018-*.out.txt` and `agents/muse/evidence/t018-*.mjs` are only on `origin/agent/architect`, so a reader of `main`
   alone cannot open the files the plan cites. That is the O-9 shape, and it is not a defect of the plan - the orchestrator
   merges task artifacts for a plan round and not `agents/**` - but the round that lands the code must bring them with it, and
   I will check for them by name when it does.

## What I did not re-run, and why

The withdrawn floor-keyed rule's own run ("all four seeds draw") is kept in git history rather than in `evidence/`. I did not
reproduce it, because it is not what ships and the projection script has since been rewritten; what would settle it is the
commit before this revision, and D-001 states its result plainly enough that a reader can find it.
