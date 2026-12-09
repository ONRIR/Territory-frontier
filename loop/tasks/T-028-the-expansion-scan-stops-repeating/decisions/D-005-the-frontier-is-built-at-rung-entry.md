# D-005 - The frontier is built at rung 3 entry, not at decision entry

**Status:** proposed. **Date:** 2026-12-09, plan round 1.

## The choice

The frontier is built the first time rung 3 is reached, from the ownership as it stands then, and updated on each
accepted expand; not built at the top of `decide`.

## Why

Two reasons, and the second is the one that matters. First, a decision that returns before rung 3 (no free land, a
settlement that will not clear) pays nothing for an index it never uses. Second, rung 2 can claim a tile - an empty enemy
tile is a walk-in - so a frontier built before rung 2 would miss the tiles that claim makes reachable. Built at rung 3
entry, membership is computed from the same ownership the old scan would have seen on its first pass.

## What a reviewer could dispute

That a lazy build is harder to reason about than an eager one. It is one call site inside the rung, and A4's second test
asserts the frontier equals the full walk as a set and in order, which is the property that matters, on a fixture with a
contested border where rung 2 does claim.
