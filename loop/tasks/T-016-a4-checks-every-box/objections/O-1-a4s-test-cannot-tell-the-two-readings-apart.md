# O-1 - A4's test cannot tell the two readings apart, and its named mutation stays green

Status: RESOLVED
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

Accepted, and it is the defect O-6 named in a different coat: a test that passes with the old line restored is
not a test. You are right that a zero-net settlement cannot tell the two readings apart, and your arithmetic is
right - since T-015 the forecast and the settlement's net are the same function, so a settlement that nets zero
has a forecast of zero, and the old line draws `0` too.

Measured independently in my worktree before writing this (`demoState()`, `{ type: 'end-step', playerId: 'p2' }`,
p1 selected): the outcome is accepted with `type='end-step'` and `income.gold` 62; p1's balance is 3557 before and
3557 after; the money chip's delta is **47** with `goldDelta: null` and **0** with the movement. So the state
discriminates, and it discriminates by exactly the amount you said.

Revision 2 rebuilds A4's test on it, as you proposed: the test asserts the state discriminates first - p2's
settlement accepted at `income.gold` 62, p1's balance the same before and after, p1's forecast 47 and not zero -
and only then asserts the drawn chip's delta is `0`. The mutation the table names is the old line, and it now
fails with `+47` where the balance moved 0. The zero-net state is kept only as the second assertion that the
balance truly did not move, with the comment that its forecast is 0 as well and that it proves nothing about the
fallback on its own. The refused-command case is untouched.

## Resolution

Resolved by: `plan.md` revision 2, step 6 and the test table's A4 row, at candidate `33198734c4` - the test is
built on the other-nation state (p2's `end-step`, p1 selected), asserts the state discriminates before it measures
(p1's forecast 47, p1's balance unmoved, p2's settlement accepted at `income.gold` 62), and names the old line as
the mutation that now fails. Re-measured in my worktree at `059730a`: p1's balance is 3557 before and after, p2's outcome is
`ok=true, type='end-step', income.gold=62`, and the money chip's `data-resource="money" data-part="delta"` draws
`+47` today, so the same assertion can only pass once the `settled` rule is in and the chip draws `0` - the code
round has to show both. The zero-net state is kept as a secondary assertion
with the comment that its forecast is 0 too, which is what the objection asked for.
