# D-006 - No integer tile keys: the parse is cached, the format is not forked

**Status:** proposed. **Date:** 2026-12-09, plan round 1.

## The choice

`parseKey` leaves the hot path by being cached inside `ownership.mjs` (D-002), not by introducing a second tile identity
(an integer id, a packed int, a parallel array) anywhere.

## Why

`key()` and `parseKey()` are the engine's one identity for a tile, used by the map, the ownership, the serializer and
every rule. A second identity would have to be kept in step with the first at every boundary, and a mismatch would be a
wrong-board bug that no test in this task would necessarily see. The task's own scope says "if the plan can show the
change stays inside the engine's own key handling and does not fork a second key format" - this plan can, so it does.

## What it costs

The parse still happens, once per rebuild rather than once per candidate per pass. The profile's 18.3% `parseKey` self
time is the per-candidate repetition, not the parse itself.
