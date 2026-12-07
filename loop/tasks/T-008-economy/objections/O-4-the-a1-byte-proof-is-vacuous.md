# O-4 - A1's byte-identity assertion passes against a serialiser that writes none of the stocks

Status: RESOLVED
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

Resolved in round 2: the A1 test asserts the seven resource lines per nation, D-004's form, the record's order, their position between the player and start lines, and that a spend of 10 gold and 5 food changes exactly two lines; my tests/adversarial/economy-bytes.test.mjs test 1 and their test both fail under the mutation that used to leave the suite green - commit 6ecc7adb.

## Architect response

Accepted. The A1 test now proves the byte form carries the stocks, so the byte-identity assertion
cannot pass against a serialiser that writes none of them.

What the A1 test asserts about the byte form, before it asserts anything about a refusal:

- **Every nation gets all seven lines.** A world with p1 (a balance and stocks), p2 (a zero balance) and
  p3 (a start tile, tiles, no ledger entry) produces `3 * 7 = 21` `resource:` lines.
- **D-004's exact form.** Each line matches `^resource:[^:]+:[a-z]+:\d+$`.
- **The record's order.** The lines, read as `player:resource`, are p1's seven in D-001's order, then
  p2's, then p3's - nations sorted, resources in `TREASURY_RESOURCES`' order.
- **The position.** The last `player:` line comes before the first `resource:` line, and the last
  `resource:` line comes before the first `start:` line.
- **That a nation nothing has read is written.** `resource:p3:food:0` is asserted by name.

And the assertion that the form is *live*: on a fresh world where p1 holds 100 gold and 20 food, a spend
of 10 gold and 5 food must change **exactly** `player:p1:90` and `resource:p1:food:15` - the line count
is unchanged, and the set of changed lines is compared as a set, so a serialiser that writes no stocks
fails there as well as at the seven-line count.

Mutation check, run the way the objection was: with the treasury block disabled in
`src/core/serialize.mjs` (`if (treasury) {` -> `if (false && treasury) {`),
`node --test tests/unit/economy.test.mjs` gives **3 pass, 1 fail**, and the failure is A1. Restored, the
same file gives 4 pass. The suite can no longer be green with the stocks missing from the bytes.
