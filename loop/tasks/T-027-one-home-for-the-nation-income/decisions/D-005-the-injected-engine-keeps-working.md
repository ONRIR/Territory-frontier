# D-005 - The injected engine keeps working: the binding is resolved in `decide`, not required of every caller

**Status:** proposed. **Date:** 2026-12-09, plan round 1, answering O-2.

## The choice

`decide` resolves the one function once: `const incomeOf = deps.nationIncome ?? nationIncome;`, and `settlementOf` calls
`incomeOf(...)`. `nationIncome` also joins the default `deps` object, so a caller that passes nothing gets it, and a
caller that passes an engine with its own `nationIncome` gets that one.

## Why not the other route

O-2's first route - name `tests/unit/ai-asks-the-engine.test.mjs` and give its `counting()` fixture a counted
`nationIncome` - is honest and keeps the call countable, and it was this plan's first choice. It was set aside because
it makes a fifth file, and the plan's confinement claim is written as a file count that a reviewer checks line by line.
`deps` is a default parameter, so *every* partial engine in the tree or in a future test would break the same way; the
fallback fixes the class rather than the instance.

## What it costs

The AI can reach the real `nationIncome` without it being injected. That is already true of `canAfford`, `nationYield`
and `nationUpkeep` in the same `deps`, so this is the existing shape rather than a new liberty - and the fallback test in
section 3 pins both directions: a four-key engine does not throw, and an injected `nationIncome` is the one that runs.

## What a reviewer could dispute

That a silent fallback hides a caller that forgot to inject. The answer is the test, not the mechanism: the four-key
engine case is asserted, so the fallback is a documented path rather than an accident.
