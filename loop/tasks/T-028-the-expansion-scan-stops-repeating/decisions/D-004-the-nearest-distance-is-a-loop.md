# D-004 - The nearest distance is a loop, not a spread

**Status:** proposed. **Date:** 2026-12-09, plan round 1.

## The choice

`Math.min(...owned.map((o) => distance(o, t)))` at `expansion.mjs:21` becomes a `for` loop that tracks the minimum, over
the cached index from D-002.

## Why

The spread builds a second array on every call and passes every element as an argument; at 16,000 cells the owned list is
thousands of entries and the profile shows GC rising from 6.9% to 12.8% with the board. The loop computes the same
integers with no allocation, and cannot hit an argument limit on a large board.

## What does not change

The arithmetic: the same `distance` from `hex.mjs`, the same `Math.min` semantics including the empty case (the existing
code seeds `nearest` with 0 when the nation owns nothing, and the loop keeps that seeding rather than starting from
`Infinity`).
