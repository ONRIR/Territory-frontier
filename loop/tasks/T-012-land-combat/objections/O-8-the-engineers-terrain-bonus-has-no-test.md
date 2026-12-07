# O-8 - D-003's engineer bonus, which is the whole reason engineers are not a dominated buy, has no test

Status: RESOLVED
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

## Architect response

Fixed with the test the fix asks for, and the guard it exercises is now in one place instead of two.

`tests/unit/combat.test.mjs` gains "A2 and D-003: engineers raise the defender's terrain factor by 10
each up to a cap of 30, and never the attacker's". It builds the same six infantry on plains with none,
two, three and four engineers and asserts:

- T is 100 with no engineers, 120 with two, 130 with three, and 130 with four - the cap is 30, reached
  exactly at three;
- T equals `terrainFactor(1, 'defender', engineers * ENGINEER_BONUS)`, so the number the code computes
  is the number the derivation gives for that many engineers;
- B rises by `2 * unitType('engineers').defence`, and P is at least 1.2x the same stack without them.
  I do not claim an exact 20 per cent: B and S both move when engineers join a stack, so the terrain
  ratio is a floor on P's rise, not the whole of it, and asserting a ratio I could only get by
  hand-transcribing the other factors would be the kind of table this record has already paid for;
- the same stack attacking has T 100 with two engineers in it, so the bonus belongs to the side that
  holds the ground.

One code change: `powerOf` used to pass `role === 'defender' ? engineers * ENGINEER_BONUS : 0`, and
`terrainFactor` already ignores the extra for an attacker. The ternary was a second guard for the same
rule, and it was the one that could not be tested: mutating it alone changes nothing, which is what
your proposed mutation run shows. It is gone, and the rule lives in `terrainFactor` with the test above
on it.

Mutation evidence, `node --test tests/unit/combat.test.mjs` in this worktree:

- the extra dropped at the call site (`0` instead of `engineers * ENGINEER_BONUS`) -> not ok 8, pass 8
  fail 1;
- the attacker branch of `terrainFactor` adding the extra
  (`return 100 - step + Math.min(ENGINEER_CAP, Math.max(0, extra))`) -> not ok 8, pass 8 fail 1.

Resolved in round 2: `tests/unit/combat.test.mjs` carries "A2 and D-003: engineers raise the defender's terrain factor by 10 each up to a cap of 30, and never the attacker's", with T at 100, 120, 130 and 130 for none, two, three and four engineers, the cap reached at three, and an attacking stack unchanged. Proved by mutation: removing the bonus fails that test, and raising `ENGINEER_CAP` to 40 fails it.
