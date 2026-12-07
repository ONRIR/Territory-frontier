# D-002 - The invariant is stated against the step's own report

**Date:** 2026-12-07.

## The choice

The test asserts `balance_after - balance_before == outcome.income.gold` for the step that ran, using the
outcome the engine returned, and it asserts nothing about how that number is derived.

## Why

A test that recomputed `gross - upkeep` would be a second implementation of the rule, and it would pass while the
engine and the test shared the same mistake - which is exactly how the double charge survived T-009's gate: the
economy tests asserted the reported income, the ledger was never compared with it, and the two disagreed by one
upkeep for as long as nobody measured the pair. Stating the invariant against the report makes the ledger and the
report the two things compared, so neither can be wrong alone.

## The state for the step where upkeep exceeds income

Built in the test, not waited for: buildings whose upkeep exceeds the nation's yield, through the same engine
calls the demo uses. The test first asserts the state it built is the one it meant (upkeep above yield, both
read from `nationUpkeep` and `nationYield`), then asserts the invariant, so a state that drifted cannot make the
test pass by measuring a step that never had a negative net.
