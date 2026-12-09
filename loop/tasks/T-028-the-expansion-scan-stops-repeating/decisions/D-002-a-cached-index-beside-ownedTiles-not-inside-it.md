# D-002 - A cached owned-tile index beside `ownedTiles`, not inside it

**Status:** proposed. **Date:** 2026-12-09, plan round 1.

## The choice

`src/core/ownership.mjs` gains `ownedIndex(playerId)`, which returns the player's tiles parsed once and kept in a frozen
array, rebuilt only when `version` changes. `ownedTiles(playerId)` keeps its signature and keeps returning a fresh array.

## Why not make `ownedTiles` itself the cache

Because a caller already mutates what it returns: `tests/unit/economy-one-home.test.mjs:58` does
`state.ownership.ownedTiles(P1).sort(...)`, in place. Returning a shared array would either throw on a frozen array or
silently let one caller reorder another's view - and that test has nothing to do with this task. The hot path is the only
consumer that wants the cached array, so it gets its own reader.

## What does not change

Who owns the keys. The parse still happens inside `ownership.mjs`, through `parseKey` from `hex.mjs`; no caller learns to
parse a key itself and no second key format appears (D-006).

## What a reviewer could dispute

That two readers of one Map is the "second home" defect T-027 was about. It is not: there is one store, one key format and
no arithmetic in either reader. The alternative - one reader with a flag - was refused for the same reason T-027's D-004
refused a flag: a caller that passes the wrong side of it gets an array it may mutate.
