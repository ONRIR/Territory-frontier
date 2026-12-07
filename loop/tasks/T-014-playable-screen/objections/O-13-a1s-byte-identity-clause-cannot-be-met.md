# O-13 - A1's byte-identity clause cannot be met, and the test normalises it away

Status: OPEN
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
