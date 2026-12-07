# D-009 - The open item this task hands to T-014: the siege rule

**Date:** 2026-12-07
**Status:** open, recorded here so it is decided in T-014 and not silently in T-013

Per the owner's ruling of 2026-12-07 13:59, T-013 does not implement a siege rule. It records it.

## What is broken

Two nations that each take an undefended frontier tile and then leave it empty can trade the same ground
for ever. Nothing in the rules rewards holding ground over taking it, and no fight is ever forced, so the
tile count stops moving while the captures do not. The match then has no ending the model offers: total
control never arrives, and neither nation is unable to recover, so the surrender in D-008 does not fire
either.

## The measured case to decide it against

`node loop/tasks/T-013-ai-nation/evidence/probe-stalemate.mjs 7 200`, on the code of this round:

- seed 7, 24x18, budget 150, the shipped policy in `src/core/ai.mjs`, zero refusals over 200 steps;
- tiles 276/124 frozen from step 75 to step 200;
- 1,235 captures in those 200 steps (642 by p1, 593 by p2), 55 changes of the tile count;
- armies spent to 3 units and 2 units; treasuries 743 and 376 gold against upkeep 559 and 283;
- `decided()` returns `null` at step 200.

## What T-014 has to settle

Whether a force that holds a tile it took costs less than one that keeps retaking it, and whether a
besieged tile loses ground over time without a fight - and if either is a rule, what the numbers are. The
owner named T-014 as the task that decides it. Until it is decided, a match like seed 7 has no ending and
T-013's record says so rather than hiding it behind a harness limit.
