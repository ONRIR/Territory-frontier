# D-005 - Ledger: the only structure that holds money

Status: ACCEPTED - T-001-territory-core reached DONE at candidate 1efb98ab, gate PASS (pass=55 fail=0, `loop/tasks/T-001-territory-core/gate/gate-r3-main.log`)
Decided by: architect

Reason: A11 requires that an expansion deduct exactly the quoted cost and that an unaffordable
one change nothing. That needs one place that owns balances, so the deduction has a subject
and "no state changed" has something to compare. If money lived in the expansion module, or
on the player, a second source of truth would appear the moment the economy task arrives.

    createLedger({ balances })            // { playerId: integer }
    balanceOf(playerId)                   // integer, 0 for an unknown player
    credit(playerId, amount)              // refuses a non-integer or a negative amount
    debit(playerId, amount)               // refuses a non-integer, a negative, or more than
                                          // the balance; returns { ok, balance, reason }
    entries()                             // sorted [playerId, balance] pairs, for serialization

Rules: integers only, no floats anywhere in money. Balances are seeded explicitly by the
caller, never randomly, so A12 stays deterministic. `debit` checks before it mutates, so a
refused debit leaves every balance untouched.

Alternatives considered: a balance field on each player object (a second source of truth as
soon as anything else pays out); negative balances allowed (turns every later economy bug into
silent debt).

Consequences: one more module and one more argument to thread into `expand`. That is the
point: money has exactly one home, and the economy task will extend it rather than replace it.
