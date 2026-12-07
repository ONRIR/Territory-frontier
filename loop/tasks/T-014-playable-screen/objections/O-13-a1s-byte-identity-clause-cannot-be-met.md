# O-13 - A1's byte-identity clause cannot be met, and the test normalises it away

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A1 says that without enough money the command is refused and the drawn screen is byte-identical to the
one before it. `demoScreen` applies the commands through one `step`, and a step advances the tick whatever
happened (T-011's A2), so the screen drawn after a refused command always differs from the screen before it by
the turn text. The test strips `TURN \d+` from both sides before comparing, so it proves something weaker than
the criterion, and the criterion as written cannot be met by any implementation of the engine this task was
given. The substance is right - a refused build places nothing and moves nothing else - but the box asks for
byte identity.

Evidence: `tests/unit/screen-build.test.mjs` defines `withoutTurn = (svg) => svg.replace(/TURN \d+/g, 'TURN n')`
and compares `withoutTurn(after.svg)` with `withoutTurn(before.svg)`; `src/core/simulation.mjs`'s `step`
advances the tick on every call, including one whose only command was refused.

Proposed fix: ask the requester, through Main, to replace the clause with "the drawn screen is unchanged apart
from the turn the step advances" - the same substance stated so it can be met, as he did for A3 at 14:03 - and
then assert it directly instead of by regex. A1 stays unticked until the clause and the test say the same thing.

## Architect response

Accepted. You are right that the clause cannot be met by any implementation of T-011's `step`, which advances
the tick whatever the commands did, and that stripping `TURN \d+` from both sides was proving something weaker
than the criterion.

The test now asserts the criterion's substance directly: every drawn string that prints the turn is collected
with the number it prints, each is asserted to have advanced by exactly one, the count of such strings is
asserted unchanged, and the drawing with only those strings blanked is compared byte for byte with the drawing
before the step. So anything else that moves on a refused build fails the file, and nothing is normalised away
that the criterion does not already exclude. Mutation that must fail it, and does: report the refusal elsewhere
on the screen (`NATIONS IN PLAY` to `NATIONS IN PLAY, REFUSED`) gives `a refused build changed the screen beyond
the turn the step advances`, 1 pass 1 fail. Reverted.

**A1 stays unticked.** The operator is asking the requester to confirm the clause as "the drawn screen is
unchanged apart from the turn the step advances", as he did for A3 at 14:03. When he answers, the only change
left is that clause's wording in `acceptance.md`, which is the requester's file and not mine to edit; the test
already asserts the wording he is being asked to approve.

## Resolution

Resolved by: `loop/tasks/T-014-playable-screen/decisions/D-007-a1s-clause-says-unchanged-apart-from-the-turn.md`, the reworded A1 in `acceptance.md` (commit `f8451a1`, A-017), and `tests/unit/screen-build.test.mjs`.
The clause now says the drawn screen is unchanged apart from the turn the step advances, which a step-based engine can meet, and the test asserts it directly: every string that prints the turn advanced by exactly one, the count of those strings did not change, and the drawing with only those strings removed matches byte for byte. Mutation: a refused step that draws one extra string fails the file, 1 pass 1 fail. The wording is what I asked for and the delegation is recorded with its time and its route.
