# D-001 - Siege and attrition: the numbers the design document leaves out

**Status:** proposed by the Architect, for the reviewer and Main. **Date:** 2026-12-08.

## What was asked

The design document assigns siege and attrition to this task (docs/design/decisions.md, the T-018 entry) and states the intent: a
besieged or cut-off tile or force loses supply and men. It carries no rate, no threshold and no definition of "cut off", so a
plan that says "siege and attrition" and leaves the numbers to the implementation is a plan that has decided nothing. This record
is the decision, before any code.

## The decision

1. **Cut off means at the supply floor.** A tile is unsupplied when `supplyAt` returns the floor of 10, which `supply.mjs` already
   documents as "no line at all": distance through the nation's own land, from the nearest source, floored. The threshold is the
   engine's own, not a new one, and there is exactly one place that computes it.
2. **One man a step.** A force standing on an unsupplied tile loses one man per step, taken from the largest record on that tile,
   and a record reduced to zero is removed. One is the smallest unit the engine can lose, so the rule is the least it can be while
   still being attrition rather than nothing.
3. **Besieged means enemy ground adjacent.** A tile that borders an enemy-held tile and carries no source accepts no recruit.
4. **A nation with no supplied tile accepts no recruit anywhere.** Its army has nothing to eat.

## Why these, and not a percentage

A percentage loss would need a rate and a rounding rule, and both would be new numbers with nothing behind them. One man a step is
the same rule the design describes, expressed in the unit the engine already moves, and it is measurable: a stack of N men on an
unsupplied tile is gone in N steps, which is a line a test can assert rather than a shape a reader has to trust.

## The measurement that makes this decision load-bearing

`evidence/t018-churn-probe.out.txt`: on seeds 7 and 11 no nation builds a source, so **every tile either nation owns is at the
floor**. The rule therefore applies to every stack on both boards from step 1, not to a corner case. That is why the rule's
effect is large and why it is not sufficient on its own: see D-003.

## What this record does not decide

Whether the ending rule's room-to-arm branch may be corrected in this task. That is D-003, and it is Main's call, not this
role's.
