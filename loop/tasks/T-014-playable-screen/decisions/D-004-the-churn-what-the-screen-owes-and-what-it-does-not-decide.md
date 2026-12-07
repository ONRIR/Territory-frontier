# D-004 - The churn: what the screen owes the player, and what this task does not decide

**Date:** 2026-12-07

## The case this answers

D-009 (T-013) leaves T-014 the siege rule, with numbers: on the demo seed two nations trade the same frontier
tiles for ever - 276/124 held from step 75 to 200 while 1,235 tiles change hands, armies spent to 3 and 2 units,
neither nation able to gain ground and neither unable to come back, so the match never ends. The owner ruled
that the rule is decided by T-014 and not by T-013.

## What T-014 decides

**The rule is not changed in this task, and the screen stops hiding the problem.** Three things, all of them
the screen's business:

1. **The selected tile's panel shows the numbers that explain a stuck attack**: the attacker's power and the
   defender's power from `powerOf`, both as the engine computes them, and whether the force is larger than the
   supply that feeds it. A player whose attack keeps failing sees the comparison instead of a silent refusal.
2. **The action bar issues the commands that change those numbers.** FORTIFY issues the hold that makes ground
   cost the attacker something, SUPPLY issues the unit that lets a bigger stack resolve, and both are in
   `COMMAND_TYPES` already. Today they draw and do nothing.
3. **A cornered AI surrenders** under T-013's `cannotRecover`, so a player pressing next-turn against an
   opponent that cannot come back is given an ending rather than an endless frontier.

## What T-014 asks of the owner rather than deciding

Two humans, or a human and an AI that can both still gain ground, still churn. The rule that ends it - ground
held costs the holder less than retaking it, or a besieged tile loses something each step - changes what the
game is, which is the owner's to set, not a screen task's. The ask goes with the measured case above and the
probe that produces it (`loop/tasks/T-013-ai-nation/evidence/probe-stalemate.mjs 7 200`), so the decision is
made against a reproduction rather than a description.

## Why not implement the rule here anyway

Because this task's out-of-scope list is the screen's, and a rule change lands in `src/core/` where the whole
match model lives: it would need its own decisions, its own measurements across seeds, and the reviewer's
judgement on game balance. Doing it inside a UI task is how a rules change arrives with no record of why.
