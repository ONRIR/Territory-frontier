# T-026 - The strip draws the income, not the yield

**Requester:** the reviewer, at Main's ruling of 09:20 EET on 2026-12-08, from T-020's review.
**Depends on:** T-020 (which names it and does not fix it).

## Why this task exists

`snapshot.mjs:167-176` builds the strip's deltas resource by resource, and three resources take three different routes:
`gold` reads `income.income.gold`; `food` reads `income.income.food` only because of the `foodIsCharged` special case, which
tests whether `UPKEEP` happens to carry a `food` key; every other resource reads `produced.yield[id]`, the gross yield. The
settlement and the card charge what the nation actually pays, so the strip can print a resource's gross while the ledger moves
its net. Today that is invisible only because `UPKEEP` charges nothing but gold and food, and a charge is added by adding a key
to `UPKEEP` - which is exactly the case the special case was written for and the case it does not generalise to.

T-020 made the settlement and the card read one function. This task is the same repair for the third surface, and it is its own
task because it changes what every resource chip shows.

## In scope

1. Every non-stock resource's strip delta comes from the income function that owns the number, not from the yield and not
   through a hand-written per-resource exception. The `foodIsCharged` branch goes.
2. The stock resource (population) keeps no delta, as now.
3. The drawn screen for every state the tree already draws is unchanged, because no state in the tree charges anything beyond
   gold and food - proven by comparing the drawing before and after, not asserted.

## Out of scope

- Changing which resources exist, what `UPKEEP` charges, or the layout and styling of the strip.
- The card and the settlement: T-020 owns those and this task assumes its result.
- Any change to `src/core/economy.mjs` beyond what reading its income function requires.

## Rules that apply to this task

- A mutation that puts the gross yield back on any one resource must fail the test, and it is recorded with its command and its
  failing assertion in the round's evidence file.
- The gate stays green and no test count drops.

## Definition of done

The criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the mutation it ran.
