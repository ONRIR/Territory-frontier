# D-004 - The churn: a stalemate is a draw, and no rule changes in this task

**Date:** 2026-12-07, revised the same day on the owner's ruling of 14:45.

## The case this answers

D-009 (T-013) leaves T-014 the siege rule, with numbers: on the demo seed two nations trade the same frontier
tiles for ever - 276/124 held from step 75 to 200 while 1,235 tiles change hands, armies spent to 3 and 2 units,
neither able to gain ground and neither unable to come back, so no ending the model offered ever arrived. The
owner ruled that T-014 decides what happens to it.

## The ruling

**A match that is not decided within the step limit ends as a draw.** The owner named three endings - total
control, a surrender and a peace vote - and a draw is the third one, not a failure of the other two. So:

1. **No new rule in T-014.** Nothing in `src/core/` changes what the game is; a screen is the wrong place to
   change a rule, and the siege/attrition idea that would break a real stalemate goes to RUN-003 with the
   measured case above and the probe that reproduces it
   (`loop/tasks/T-013-ai-nation/evidence/probe-stalemate.mjs 7 200`).
2. **The harness reports the draw with its reason.** `runMatch` returns an ending of `{ winner: null, reason:
   'draw at the step limit' }` with the steps it played and the ground each nation held, instead of `result:
   null`, so a caller cannot mistake a stalemate for a match still running.
3. **The screen shows it as a draw.** The result panel says the match is drawn and why, and it does not colour
   a nation as the winner. Pretending someone won a frontier that did not move is the same lie as printing a
   number the model does not have.

## What the screen owes the player while the frontier will not move

Three things, all of them the screen's business and none of them a rule change:

1. **The selected tile's panel draws the numbers that explain a failing attack**: the attacker's and the
   defender's power from `powerOf`, and whether the force is larger than the supply that feeds it. A player
   whose attack keeps failing sees the comparison instead of a silent refusal.
2. **FORTIFY and SUPPLY issue the commands they draw.** Both are in `COMMAND_TYPES` already and both draw
   today with nothing behind them; after this task they hold ground and raise a resolvable force.
3. **A cornered AI surrenders** under T-013's `cannotRecover`, so a player is never left pressing next-turn
   against an opponent that cannot come back. That ending already exists; this task draws it.

## What would change this decision

RUN-003, if the owner takes the siege rule there. Then a stalemate would end by attrition rather than by the
step limit, and the draw would become the fallback for the cases the rule still cannot decide.
