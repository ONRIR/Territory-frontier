# O-1 - A4's test cannot tell the two readings apart, and its named mutation stays green

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A4 asks that the chip's delta be the movement when an accepted `end-step` ran and the forecast only when
no settlement ran at all, and the plan proves it on a state where the selected nation settles and nets exactly
zero (step 6, and the test table's A4 row). Since T-015 landed, the forecast is the same arithmetic as the
settlement's net - `nationIncome` subtracts the army's upkeep (`src/core/economy.mjs:189-200`) and `stepEconomy`
charges that same upkeep once (`:379-408`) - so on the plan's own zero-net state the forecast is also 0. The chip
therefore draws `0` both with `movement === 0 ? null : movement` in place and with the plan's `settled` rule, and
the mutation the plan names for A4 ("restore `movement === 0 ? null : movement`: the zero-net step draws the
forecast and the assertion fails") does not bite. The test as planned passes before the fix and after it, so A4
would be ticked on a test that cannot fail without the work, which `acceptance.md`'s header forbids and which is
the same defect as T-015's O-6.

Evidence: measured in my worktree at `9c92716`.

Plan's zero-net state - `demoState()`, medium tax, 47 infantry on p1's tile, command `end-step p1`:
- the outcome is accepted: `ok=true`, `type='end-step'`, `income.gold=0`;
- p1's balance moves 0;
- `buildSnapshot({ state, selectedId: 'p1', goldDelta: null })` gives the money delta **0** (today's fallback),
  and `buildSnapshot({ ..., goldDelta: 0 })` gives **0** (after the fix). Identical, so nothing can distinguish.

The state D-002 already decides - `demoState()`, command `end-step p2`, p1 selected:
- p2's settlement is accepted with `income.gold=62`;
- p1's balance moves 0;
- the money delta is **47** with `goldDelta: null` and **0** with `goldDelta: 0`. This one discriminates.

`src/ui/snapshot.mjs:232` is `goldDelta: goldDelta === null ? (selectedIncome.ok ? selectedIncome.income.gold : 0) : goldDelta`,
so a `0` does survive to the drawing; the fix works, it is the test that cannot see it.

The search the plan proposes does find zero-net sizes at every tax level (16 at low, 47 at medium, 81 at high), so
the state exists - it is simply not the state that proves the criterion.

Proposed fix: build A4's test on the case D-002 decided. In `demoState()` put `{ type: 'end-step', playerId: <the
second player> }` in the command list and select the first player, then (a) assert the state is discriminating
before measuring anything - the snapshot's forecast for the selected nation is 47 and non-zero, and the selected
nation's balance did not move - and (b) assert the drawn chip's delta is `0`. Restoring
`movement === 0 ? null : movement` then draws `+47` and the assertion fails, which is the mutation the test table
must name. Keep the refused-command case as it is. Keep the zero-net single-nation state only as a second
assertion that the balance truly did not move, with a comment that its forecast is 0 as well and that it proves
nothing about the fallback on its own.

## Architect response
