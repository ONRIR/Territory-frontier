# D-001 - the strip reads the one income function

**Task:** T-026. **Status:** proposed with the plan. **Date:** 2026-12-09.

## The question

The strip's deltas must come from the function that owns the income. Do they read `nationIncome` directly for every
resource, or does `economy.mjs` gain a function that returns the row deltas for the strip to call?

## The decision

**Read `nationIncome(...).income[id]` for every non-stock row, in `snapshot.mjs`.** No new export.

## Why

- `nationIncome` already returns a key for every income resource: `netOf` starts from `{ ...gross }` and overwrites only
  the keys `UPKEEP` carries (`economy.mjs:193-197`). So one expression covers gold, food and the six others, and a resource
  nothing charges reads its yield through the same path. That is why the exception can go instead of being moved.
- A row-delta function in `economy.mjs` would be a second function over the same read. T-020 and T-027 each closed one
  case of a number with two homes; the fix here should not open a third.
- The reading is one line per row and `economy.mjs` does not change, so the task's out-of-scope line ("any change to
  `src/core/economy.mjs` beyond what reading its income function requires") holds with room to spare.

## What it costs

`snapshot.mjs` stops calling `nationYield`. The strip still draws `0` when `nationIncome` refuses (`income.ok` false),
which is what it drew before for every row when its own call refused.

## What would change my mind

If `netOf` ever stopped carrying the unpaid keys, the strip would draw `undefined` for them. The test asserts every drawn
delta is an integer for every non-stock resource, so that would be a red test and not a silent gap.
