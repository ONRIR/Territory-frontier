# D-001 - The frontier is kept in map order, because the tie-break draws from the seeded generator

**Status:** proposed. **Date:** 2026-12-09, plan round 1.

## The choice

The candidate set the expand rung iterates is the unowned land tiles adjacent to a tile this nation owns, kept in
`tilesInOrder` order - `(q asc, r asc)` - and re-sorted into that order whenever it changes, rather than iterated in
insertion order out of a `Set` or a `Map`.

## Why

`tieBreak` (`ai.mjs:212`) is `tied[Math.floor(rng() * tied.length)]`. It consumes the seeded generator, so the result
depends on how many ties were pushed and in what order they were pushed. A frontier that holds the same tiles in a
different order produces the same set, the same scores, the same number of ties - and a different tile. The task's A1
would then fail for a reason that has nothing to do with the optimisation being wrong.

## Why not sort only when there is a tie

That is the same work with a branch, and it makes the invariant harder to see. The frontier is tens of tiles, not
thousands; sorting it once per pass is not what this task is trying to remove.

## What a reviewer could dispute

That keeping map order is even necessary, since a different but deterministic order would still be reproducible. It would
be reproducible and it would not be the same match: A1 says element for element against the pre-change build, and the
pre-change build visits `tilesInOrder(map)`.
