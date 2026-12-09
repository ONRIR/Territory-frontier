# D-003 - `gapTo` is memoized per decision, not replaced by a distance field

**Status:** proposed. **Date:** 2026-12-09, plan round 1.

## The choice

Each candidate's gap to the enemy is computed at most once per decision, memoized on the tile key, instead of
`Math.min(...enemies.map(...))` on every pass for every candidate (`ai.mjs:282`).

## Why a memo and not a field

A multi-source distance field over the map would be faster still, and it would be a second notion of "distance to the
enemy" living beside `hex.mjs`'s `distance` - a new home for a rule that already has one, which is the defect the previous
task in this list existed to remove. The memo reuses the same `distance` on the same array; it removes the allocation and
the repetition and changes no number.

## What a reviewer could dispute

That the memo can go stale. `enemies` is captured once at `ai.mjs:207` and the old code re-read that same closure on every
call, so the memo cannot be staler than what it replaces. If an earlier rung changes enemy ownership, the old code used
the stale list too; this decision adds no new staleness, and the plan says so rather than claiming the case cannot
happen.
