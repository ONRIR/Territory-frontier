# D-002 - The delta follows what ran, and it is the selected nation's own movement

**Date:** 2026-12-07.

## The choice

In `src/ui/screen.mjs`, the chip's delta stops being decided by the number and starts being decided by what ran:

```js
const settled = outcomes.some((outcome) => outcome.ok && outcome.type === 'end-step');
const goldDelta = settled ? drawn.ledger.balanceOf(deltaPlayer) - goldBefore : null;
```

`null` means "no settlement ran, so the nation's forecast stands in" and is the only case where the snapshot's
`nationIncome` value is drawn as the delta. An accepted `end-step` prints the movement the ledger made, including
`0`.

## Why this side

`movement === 0 ? null : movement` reads a fact about the state where the question is about the event. Two
different things produce a zero movement: no `end-step` in the command list (a refused build, a step that was
never asked for) and an `end-step` whose settlement nets exactly nothing. In the first the forecast is the useful
number and it is true; in the second the forecast is a number the balance did not move by, which is the same
disagreement between the drawn value and the drawn delta that O-12 was raised for.

`outcome.ok && outcome.type === 'end-step'` is the event itself: `step` records every command's outcome with its
`type` and `ok` (`src/core/simulation.mjs:121,127`), so the screen can tell the two apart without inventing a
signal.

## The other-nation case, recorded because a reviewer could read the criterion the other way

If an accepted `end-step` in the list is for another nation, the selected nation's balance did not move, so its
delta is `0` - not its forecast. That is what "the delta is the movement when an accepted `end-step` ran" says,
and it is true of the selected nation: its money did not move this step. The alternative reading - "forecast
unless *this* nation settled" - would print a forecast for a nation whose treasury is being drawn beside a step
that ran, which is the shape of disagreement O-15 is about. The screen's chip describes the selected nation, so
the selected nation's movement is the number; the round's report says so plainly rather than leaving it to be
found.

## What it costs

One extra pass over `outcomes` (already in hand) and no change to `step`, the settlement or the ledger. A refused
command keeps today's behaviour exactly: no accepted `end-step`, so the forecast is drawn, and A1's alarm stays
green. The only behaviour that changes is a settlement that nets zero, which prints `0`.

## The number that made this record wrong once

The first version of this record ended "on the demo state every step moves 24". That was the double-charge
arithmetic T-015 removed: after T-015 an `end-step` moves p1 by **47** and p2 by **62** on the demo state, and the
card in the same drawing still reads `UPKEEP 23`. The conclusion it supported - that no existing step reaches the
zero path - holds; the figure was stale, and the reviewer's O-2 caught it. The same stale 24 is in `task.md`,
which is the requester's text; Main authorised its correction as A-024.

## Which state proves the rule, and which only looks like it does

Since T-015 the forecast and the settlement's net are the same arithmetic, so a settlement that nets zero has a
forecast of zero: the chip draws `0` under the old line and under the new rule, and such a state cannot tell them
apart. The state that can is the other-nation case above - p2's `end-step` with p1 selected, p1's forecast 47 and
its balance unmoved - and that is the state A4's test is built on, with the state asserted to discriminate before
the drawing is asserted at all (O-1).
