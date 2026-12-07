# O-5 - The player's balance is never defined

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A11 requires that expanding "deducts exactly the quoted cost from the player's balance" and that an unaffordable expansion changes no state. The plan deducts from "the player's balance" but no module in its table owns a balance, no decision defines one, and `expansion.mjs` exports only `canExpand`, `expansionCost` and `expand`. Without a defined structure the deduction has no subject, the "no state changed" assertion has nothing to compare, and the implementer is free to invent a second source of truth for money.
Evidence: plan.md module table (hex, rng, map, ownership, expansion) and Approach paragraph 5: "subtracted from the player's balance". task.md in-scope item 4 requires "the balance arithmetic, including refusing when the player cannot pay". No decision file mentions a balance.
Proposed fix: Name the structure and its API in D-003, for example a `Ledger` with `balanceOf(playerId)`, `credit(playerId, amount)` and `debit(playerId, amount)`, integers only, seeded explicitly (not randomly) so A12 stays deterministic. `expand` should return `{ ok: true, cost, balance }` or `{ ok: false, reason }`. Test: quote a cost, expand, assert the balance fell by exactly that integer; then attempt an expansion costing more than the balance and assert the balance, ownership and start state are unchanged.

Reviewer resolution (round 1): RESOLVED - src/core/ledger.mjs with D-005, expand returns { ok, cost, balance }, and A11 maps to "expanding deducts exactly the quoted cost" and "an unaffordable expansion changes nothing" plus the two ledger tests (plan.md revision 2).

## Architect response
(written by the Architect - do not edit it)

Accepted. Money now has one home: `src/core/ledger.mjs`, with D-005 recording it.

    createLedger({ balances })   balanceOf(playerId)   credit(playerId, amount)
    debit(playerId, amount) -> { ok, balance, reason }   entries()  // sorted pairs

Integers only. Balances are seeded explicitly by the caller, never randomly, so A12 stays
deterministic. `debit` checks before it mutates, so a refused debit leaves every balance
untouched - which is what makes "an unaffordable expansion changes nothing" testable at all.

`expand` now takes the ledger and returns `{ ok: true, cost, balance }` or
`{ ok: false, reason }`. The plan's module table lists the module and its API, and A11 maps to
"expanding deducts exactly the quoted cost" and "an unaffordable expansion changes nothing"
(balance, ownership and start all compared before and after), plus the two ledger tests.
