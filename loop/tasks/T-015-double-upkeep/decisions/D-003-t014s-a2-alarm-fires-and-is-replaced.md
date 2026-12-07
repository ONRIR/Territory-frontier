# D-003 - T-014's A2 alarm fires, and what replaces it

**Date:** 2026-12-07.

## What was left behind

T-014's D-005 recorded the double charge as T-015 and said so in the code: `tests/unit/screen-step.test.mjs`
asserts that the movement the ledger made and the settlement's reported net are **different** numbers, so the
day this task lands the test fails and D-005 is re-read. That is the alarm, and this task is the day.

## The replacement

The assertion flips: the chip's drawn delta, the card's INCOME/TURN and the movement of the ledger are one
number, read from the drawn text and from the state, which is T-015's A2. The line that said "the movement and
the settlement agree, so the delta is no longer measuring anything" becomes the assertion that they agree.

## What this task does not touch

The zero-movement fallback (`movement === 0 ? null : movement`) is the reviewer's O-15 on T-014, and it is
carried as a criterion by **T-016's A4** - named there by A-021 (`0453d3b`) after O-3 pointed out that a
decision record may not hand work to a task that does not visibly own it. It is about telling a refused command
from a step that netted nothing, not about the double charge, so nothing of it is done here. After this task
the demo state moves 47 a step, so the fallback is still unreached by the demo, and T-016 changes how it is
decided.
