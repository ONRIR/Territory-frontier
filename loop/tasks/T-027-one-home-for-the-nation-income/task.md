# T-027 - One home for the nation's income

**Requester:** the owner, at 02:08 EET on 2026-12-09, through Main, as the third item of his ordered review before any
T-021 code. **Approval to write this file:** A-115.
**Depends on:** T-020 (one function owns the income) and T-015 (upkeep charged twice). **Does not depend on T-021** and is
not T-021 code, so the owner's hold on T-021 does not cover it.

## Why this task exists

T-015's objection O-7 is still open on a DONE task, and it is a correctness defect, not tidying: **the nation's income is
computed in two places.** `nationIncome` (`src/core/economy.mjs:190`) subtracts the upkeep from the yield, and
`stepEconomy` (`:375`) has its own path that subtracts the gold and food upkeep inline when the treasury cannot pay. They
agree today because they call `nationYield` and `nationUpkeep` with the same arguments; they will stop agreeing the day
either one changes alone. The owner's words: "one source of truth, every consumer uses it, and tests that fail if the two
ever disagree."

## Scope

- One function owns a nation's income. Every consumer reads that function's result: the settlement, the card and the strip
  that draw it, and the AI's own affordability guard.
- A test that fails if a second computation of income appears anywhere, and a test that fails if any two paths disagree on
  any map size.
- Nothing else. No balance change, no rate change, no new resource, no UI change beyond what follows from reading the one
  function.

## Not in scope

The performance work (T-020c's profile shows the expansion scan, not the settlement, is where a decide call spends its
time); the two-language work (T-024); anything under `docs/`, `README.md` or `loop/state/`; and any change to what the
economy pays.
