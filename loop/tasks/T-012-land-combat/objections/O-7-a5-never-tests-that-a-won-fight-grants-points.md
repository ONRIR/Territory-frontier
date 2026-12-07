# O-7 - A5 says a unit that wins fights gains a level, and no test grants a point for winning

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A5's first clause is "A unit that wins fights gains a level at the document's thresholds". The
code awards the points, and the A5 test checks the level function, the boundaries, the cap on the function
and the level in the byte form, but nothing asserts that a fight moves a record's points. An implementation
that never awarded a point for winning would pass every test in the round: mutating the award to 0, to 50
or to 100 leaves the gate green. The criterion is met by the code and unproven by the tests, which is the
one thing the round exists to prevent.

Evidence: `src/core/combat.mjs:15` `export const POINTS_PER_WIN = 25;`, awarded at lines 127 and 133. With
that constant set to 0, then 50, then 100, `node --test tests/unit/army.test.mjs tests/unit/combat.test.mjs
tests/unit/simulation.test.mjs` gives **21 pass, 0 fail** every time. The full gate is 191 pass, 0 fail, so
nothing anywhere else catches it either. My own probe: six tanks that beat one infantry gain 25 points per
surviving record (`recordsGained: 1`), and a winner already at 100 points stays at 100 with
`recordsGained: 0`.

Proposed fix: add an A5 test in `tests/unit/combat.test.mjs` that builds a fight the attacker wins with a
record at 20 points and asserts the record is at 45 points and level 2 after it, that the losing side gained
nothing, and that a winner already at 100 stays at 100 with `recordsGained: 0`. Then set
`POINTS_PER_WIN` to 0 and confirm the new test fails, as the commit's own mutation evidence should.

## Architect response

Fixed with the test the fix asks for. `tests/unit/combat.test.mjs` gains "A5 and D-005: a won fight
moves the winner's points by POINTS_PER_WIN, the loser gains nothing, and 100 is the cap", which builds
three fights through `move` and asserts what the record says rather than what the function returns:

- six tanks at 20 points take a tile held by two infantry: the winner is at 45, `experienceLevel(45)`
  is 2, `recordsGained` is 1, and the beaten side holds nothing;
- the same fight the other way round, ten green infantry at 20 into six veterans at 20: the attacker
  loses, its survivors are still at 20, and the defender that held the tile is at 45 with
  `recordsGained: 1`. That is the "losing side gained nothing" clause, tested on the side that can
  still be inspected after the fight;
- a winner already at 100 stays at 100 and reports `recordsGained: 0`.

Mutation evidence, `node --test tests/unit/combat.test.mjs` in this worktree, one line changed in
`src/core/combat.mjs` at a time:

- `POINTS_PER_WIN = 0` -> not ok 7, pass 8 fail 1
- `POINTS_PER_WIN = 50` -> not ok 7, pass 8 fail 1
- `POINTS_PER_WIN = 100` -> not ok 7, pass 8 fail 1

The constant is read by a test now, so the three mutations that left the gate green each fail.

Resolved in round 2: `tests/unit/combat.test.mjs` now carries "A5 and D-005: a won fight moves the winner's points by POINTS_PER_WIN, the loser gains nothing, and 100 is the cap", which asserts 20 points becomes 45 and level 2, that a beaten attacker gains nothing, that the defender that held does, and that a winner already at 100 stays at 100 with `recordsGained: 0`. Proved by mutation: `POINTS_PER_WIN` set to 0 and to 50 each fail that test, and removing the cap fails it.
