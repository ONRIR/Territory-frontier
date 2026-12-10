# D-005 - one water terrain, and a coastal predicate

**Task:** T-022. **Status:** adopted on the owner's decision of 2026-12-09 (relayed by Main), answering Q5. **Date:** 2026-12-09.

## The question

Is the sea one domain, or does the naval layer need coast and open sea as two terrains - which changes map generation,
not only a rule?

## The decision

**One water terrain.** The map keeps the single `water` row it has (`difficulty 3, movement 3, population [0,0],
resource [0,3]`), and the rules that need to tell shallow water from open sea read a predicate `isCoastal(tile)` computed
in `src/core/naval.mjs`: a water tile with at least one adjacent land tile.

## Why

- The distinction is a **rule** need first and a **map** need second. A predicate gives every rule the distinction without
  a generator change, a new terrain row in every map fixture, or a re-baseline of the map tests.
- It moves no saved bytes: a map generated today stays the same map, so the geometry study's states, the goldens and the
  fixtures all keep their meaning.
- If he later wants the sea to *look* two kinds, a `coast` terrain can be added under the same predicate, and the rules
  written against it do not change.

## What it costs

One new module (`naval.mjs`) and one predicate. No change to `map.mjs`, `economy.mjs`, or any map fixture.

## What the owner reserved

**He reserved this one.** If he later wants two water types - a coast terrain that is drawn and generated - that is a
generator change and a new task, and this decision is superseded rather than amended.

## What would change my mind

If a rule needs a distinction the adjacency predicate cannot express - "open sea" meaning water more than N tiles from any
land, say - then the predicate becomes a computed distance field, which is still not a new terrain, or the generator has to
classify, which is the reserved change.
