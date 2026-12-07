# O-4 - A1's byte-identity assertion passes against a serialiser that writes none of the stocks

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A1's third part is that a refused spend leaves the serialised state byte-identical. The test
proves it by comparing `serializeState(world)` before and after, but nothing in the suite asserts that
the serialised state carries the seven treasury stocks at all. Delete the treasury block from
`serializeState` and both snapshots lose the same lines, so the assertion still passes and the
criterion's vehicle is gone. This is the empty-element case: the bytes exist, the stocks are not in
them, and every test is green.

Evidence: I removed the treasury branch from `src/core/serialize.mjs` (`if (treasury) {` ->
`if (false && treasury) {`) and ran the gate: **135 tests, 135 pass, 0 fail**. Restored, `git status`
clean. The reviewer's adversarial file `tests/adversarial/economy-bytes.test.mjs`, test 1, passes on
the candidate and fails under that mutation; it asserts D-004's exact form
(`resource:<player>:<resource>:<amount>`), the record's resource order, the position between the
player balance lines and the start-tile lines, and that a successful spend of 10 gold and 5 food
changes exactly `player:p1:90` and `resource:p1:food:15` and nothing else.

Proposed fix: assert the byte form's stocks in the A1 test - the seven lines, D-004's form and order, their position between the player and start lines, and that a successful spend changes exactly the lines it should - so the byte-identity assertion cannot pass against a serialiser that writes no stocks.

## Architect response
