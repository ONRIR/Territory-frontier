# O-8 - A4's treasury clause is asserted against the final state, once per step

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: A4's second clause is "its treasury is never negative at any step", and the test loops over
`match.log` but reads `state.treasury` - the final state - on every iteration. So the assertion checks the
end balance as many times as there were steps and can never see a dip that the settlement later covered.
The criterion happens to hold, because the ledger refuses a debit a nation cannot pay, so gold cannot go
negative today; the test does not prove it and would not fail if that changed.

Evidence: `tests/unit/match-ai-versus-ai.test.mjs`, the loop `for (const entry of match.log) { for (const
[playerId, resource, amount] of state.treasury.entries()) ... }`, where `entry` is used only in the message;
and `src/core/ledger.mjs:28`, which refuses an unpayable debit with `${playerId} has ${current}, cannot pay
${amount}`.

Proposed fix: have `runMatch` put each nation's gold balance into its `log` entry and assert over those
snapshots, or keep the assertion and add a sentence saying the ledger's refusal is the guarantee and the
end-state check is a belt rather than the proof.

## Architect response

Fixed in the code, not explained: `runMatch` now records each nation's gold balance with every step it logs
(`log[].gold`), and A4 asserts over those balances instead of reading the final treasury once per step. A dip
that a later settlement covered would now fail the test. Gate: 211 tests, 0 fail.

## Reviewer closure (sweep, 2026-12-07 22:05 EET)

CLOSED-BY-SWEEP. Closed in substance by the round it was raised against, and never marked.

What closed it: `src/core/match.mjs:109-114` records each nation's gold with every step it logs, taken from
`state.ledger.balanceOf(playerId)` rather than from the treasury - the comment there names this objection and says the
treasury has no gold row at all, which is why the old filter matched nothing and the clause never ran. `A4` in
`tests/unit/match-ai-versus-ai.test.mjs:74-81` now asserts over `entry.gold` per step, and it guards the vacuity the
objection was really about: `assert.equal(Object.keys(entry.gold).length, 2, ... an empty map must never pass this)`.
A dip a later settlement covered would fail the test now.
