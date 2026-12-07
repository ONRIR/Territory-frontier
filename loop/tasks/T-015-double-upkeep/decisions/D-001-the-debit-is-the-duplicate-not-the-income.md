# D-001 - The debit is the duplicate, not the income

**Date:** 2026-12-07.

## The choice

Remove `ledger.debit(playerId, full.upkeep.gold)` from `stepEconomy` (`src/core/economy.mjs:390`) and leave the
income as it is. The alternative - keep the debit and stop subtracting the upkeep from the income - was
rejected.

## Why this side

The record defines what `income` means, and it defines it as net. `stepEconomy`'s own comment: "the income is
the full yield less both upkeeps". T-009's D-005 built the refused branch on the same meaning: an unaffordable
step pays no gold upkeep and reports the tiles' gold alone, not gross. The card prints that figure as
INCOME/TURN and the operator's scope for this task is that the three surfaces agree on one number.

Keeping the debit and reporting gross would change what every caller reads: the settlement's `income.gold`
would become gross while `income.food` stayed net, the card would print gross, and the invariant would then be
"balance moved by income less upkeep" - two numbers again, in a different place. Removing the debit leaves one
arithmetic path: the ledger moves by exactly the income the step reports, and the same figure is what the
settlement reports and what the card prints.

## What it costs

The ledger is not touched by `stepEconomy` at all for an affordable step; `applyIncome` credits the net. The
affordability test still reads the balance before anything is applied, so a nation that cannot pay still pays
nothing - the refused branch is untouched, and its T-009 tests must stay green.

## Independent evidence: the AI already plans against one debit

`src/core/ai.mjs` models the settlement as `balance - spend + gross - upkeep` (its comment at line 23, and
`canPay` at 172-174). The AI has been planning against the one-debit arithmetic since T-013, so a second code
path - written independently of `stepEconomy` - already assumed the reading D-001 chooses. That is the
corroboration the reviewer asked for, and it is in the record now.

## Measured, demo state

Gross gold 70, upkeep 23, reported income 47, movement 24 before; movement 47 after. The difference is exactly
one upkeep.
