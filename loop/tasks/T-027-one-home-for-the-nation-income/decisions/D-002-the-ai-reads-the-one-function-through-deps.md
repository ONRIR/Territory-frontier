# D-002 - The AI's settlement forecast reads the one function through `deps`, not two calls of its own

**Status:** proposed. **Date:** 2026-12-09.

## The choice

`src/core/ai.mjs`'s `settlementOf` (`:167-175`) calls `deps.nationIncome(...)` once and takes `income.gold` and
`upkeep.gold` from it; `settlementWillClear` (`:190`) reads the same object instead of re-deriving `balance + gross -
upkeep`. `nationIncome` joins the injected `deps` at `:136`.

## Why it is the AI's and not the engine's business

The AI is allowed to ask what the settlement will see; it is not allowed to compute it. T-020c established the same rule
for affordability ("the AI may not compute affordability itself; it may only ask the engine's verdict"), and this is the
same sentence applied to the income.

## What could move, and how it is caught

The AI's forecast changes only where the three numbers ever differed, which today is nowhere on the measured fixtures -
so the expectation is that **no decision changes**. A5's golden and the existing AI tests (A14 among them) catch a move;
the completion report compares the accepted-order counts at the bench sizes rather than claiming a timing change.

## The alternative, and why it is refused

Leaving `settlementOf` as it is: refused. It is the third home of the same arithmetic, and it agrees by coincidence of
arguments rather than by construction - the failure mode T-020 was written about.
