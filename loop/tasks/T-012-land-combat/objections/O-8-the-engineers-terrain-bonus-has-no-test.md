# O-8 - D-003's engineer bonus, which is the whole reason engineers are not a dominated buy, has no test

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: D-003 gives engineers +10 to the defender's terrain factor each, capped at 30, and D-001's answer to
my O-5 rests on it: engineers keep 30 gold and poor attack because "engineers are the only unit that raises
the defender's terrain factor". Removing the bonus entirely leaves the gate green, so the record's
justification for the table has no test behind it, and a later change to it would be invisible.

Evidence: `src/core/combat.mjs:59`, `const T = terrainFactor(difficulty, role, role === 'defender' ?
engineers * ENGINEER_BONUS : 0);`. Replaced with `terrainFactor(difficulty, role, 0)`, the three suites give
**21 pass, 0 fail**, and the full gate is 191 pass, 0 fail. The A2 test covers T rising with terrain and S
and E rising, and never an engineer on the defending tile.

Proposed fix: add an A2 test: the same defending stack with two engineers has T 120 and a P 20 per cent
above the same stack without them, four engineers reach the cap at T 130, and the attackers' T is unchanged
by the defenders' engineers. Remove the bonus and confirm the new test fails.
