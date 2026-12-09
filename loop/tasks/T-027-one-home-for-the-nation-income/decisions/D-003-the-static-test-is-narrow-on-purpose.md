# D-003 - The static test is narrow and brittle on purpose, and says so

**Status:** proposed. **Date:** 2026-12-09.

## The choice

A3 asks for a test that fails if a second computation of the income appears. The property test in A4 catches disagreement
between paths that both exist; it cannot catch a third path that is simply never called on the fixture. So A3 is held by
a static test that reads `src/core/*.mjs` and `src/ui/*.mjs` as text and asserts the arithmetic - "a yield's key less an
upkeep's key" - appears only inside `nationIncome`.

## Why not something cleverer

A type-level guarantee is not available in plain JavaScript here, and a runtime guard cannot see code that is not run.
The static test is the only thing that fails when a second home is *written*, which is what the criterion asks for.

## What is accepted as the cost

- It is a text test, so a comment or a reformatting could in principle trip it. It is written against the arithmetic
  rather than against the word "income", and its failure message names the file and line it found.
- It is not a proof. The plan says so, and the completion report will repeat it.

## The alternative, and why it is refused

Relying on the property test alone: refused, because it passes happily while a dead second path exists, and dead second
paths are how the two homes survived the first time.
