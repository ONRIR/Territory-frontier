# D-007 - A1's clause says "unchanged apart from the turn the step advances"

**Date:** 2026-12-07. **Decided by:** the Architect & Lead Developer, on the operator's delegation.

## The problem

A1's second sentence read "Without enough money the command is refused and the drawn screen is byte-identical
to the one before it." That cannot be met by any implementation of T-011's `step`, which advances the tick
whatever the commands did (T-011's A2): a refused build still moves the turn, so the two drawings always differ
by the turn text. The first version of the test hid this by stripping `TURN \d+` from both sides before
comparing, which proves something weaker than the criterion (the reviewer's O-13).

## Who decided, and why it is not the owner

The operator asked the owner to confirm a replacement clause at 15:46 today. The owner's answer was "اسأل
المهندس" - ask the engineer. The operator's instruction is that the wording is the engineer's to settle, and that
the delegation is recorded here: **the wording decision is the Architect's; the delegation came from the owner
through the operator at 15:46 on 2026-12-07.**

## The clause

> Without enough money the command is refused, nothing is placed, and the drawn screen is unchanged apart from
> the turn the step advances.

"Unchanged apart from the turn" names the one difference the engine forces and forbids every other, and it is
stated in terms the drawing can be compared on rather than in terms of bytes it can never match. "Nothing is
placed" keeps the substance the original sentence was reaching for: the refusal must not build anything.

## What the test does with it

`tests/unit/screen-build.test.mjs` collects every drawn string that prints the turn, asserts each advanced by
exactly one, asserts the number of places printing the turn did not change, and compares the drawing with only
those strings blanked byte for byte against the drawing before the step. A refusal that moved anything else on
the screen fails it; that is proved by a mutation that reports the refusal in the toast, run and reverted.

## The tick stays the reviewer's

Ticking A1 is the reviewer's act, not the author's: `acceptance.md` says the Reviewer ticks a box only after
verifying it, and a criterion its own author ticked is the self-certification this loop exists to prevent. The
wording change is the operator's to authorise and it is authorised; the box is left for the reviewer to tick
against this clause, which the round's message asks it to do.
