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
2. **A cornered AI surrenders** under T-013's `cannotRecover`, so a player is never left pressing next-turn
   against an opponent that cannot come back. That ending already exists; this task draws it.
3. **A match that cannot be decided ends as a draw** - the ruling above - and the screen draws it without a
   winner.

## Correction, revision 3 (O-1): FORTIFY and SUPPLY stay inert and out of scope

Revision 2 said those two controls "issue the commands they draw. Both are in `COMMAND_TYPES` already". That was
wrong, and the reviewer measured it: `src/core/commands.mjs:12` is `['expand', 'build', 'upgrade', 'end-step',
'recruit', 'move']` - six types - and `KEYS` and `COMMAND_TOKENS` carry the same six. Neither FORTIFY nor SUPPLY
is among them, so the two controls draw today and do nothing, and after this task they still draw and still do
nothing. **They stay inert and out of scope.** Giving them commands means two new command types in T-011's set,
with their own decision, their own refusals and their own tests, and it needs the owner's word; it cannot ride
inside a task whose own scope says no rule changes here. D-001's test - every control's command is one
`validateCommand` accepts - is satisfied by building `controls` from the three commands this task owns, so an
inert control has no command to fail the test with.

## What would change this decision

RUN-003, if the owner takes the siege rule there. Then a stalemate would end by attrition rather than by the
step limit, and the draw would become the fallback for the cases the rule still cannot decide.
