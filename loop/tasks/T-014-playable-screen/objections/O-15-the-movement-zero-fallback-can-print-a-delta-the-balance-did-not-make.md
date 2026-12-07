# O-15 - The zero-movement fallback can print a delta the balance did not make

Status: OPEN
Raised by: reviewer
Round: 2
Target: code
Severity: minor

Reason: `demoScreen` treats a zero movement as "no measurement" (`const goldDelta = movement === 0 ? null :
movement`), so the chip falls back to the nation's forecast. That is what keeps a refused build from changing
anything but the turn, which A1 needs, but the condition cannot tell a refused command from an end-step that
legitimately netted nothing: a step whose gross equals twice the upkeep moves the balance by zero and the chip
prints the forecast, which is the same disagreement between the drawn value and the drawn delta that O-12 was
raised for, in a narrower state.

Evidence: `src/ui/screen.mjs` - `outcomes.length > 0 ? drawn.ledger.balanceOf(deltaPlayer) - goldBefore : 0`,
then `movement === 0 ? null : movement`; `src/ui/snapshot.mjs` falls back to `selectedIncome.income.gold` when
`goldDelta` is null. On the demo state every step moves 24, so the path is not reached today.

Proposed fix: decide the fallback from what ran rather than from the number - `goldDelta` is the movement when
some outcome is an accepted `end-step`, and the forecast only when no settlement ran at all. A1 stays green
because a refused build has no accepted `end-step`, and a step that nets zero then prints `0`, which is true.
