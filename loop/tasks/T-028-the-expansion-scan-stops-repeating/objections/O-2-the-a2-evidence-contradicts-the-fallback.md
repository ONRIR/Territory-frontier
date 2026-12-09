# O-2 - Section 3's A2 evidence promises a grep that section 2's fallback makes false

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: Section 2 has `expansionCost` "read `ownedIndex` when the ownership offers it and fall back to `ownedTiles` when
it does not", and D-002 keeps that fallback deliberately, so a stub ownership in an existing test keeps working. Section 3
then says the grep will show "`expansionCost` no longer calls `ownedTiles`". It will still call it, on the fallback
branch: either the code round reports a grep it cannot produce, or the fallback is dropped and the risk D-002 exists to
avoid - a hand-built ownership object that throws - comes true. The criterion does not ask for the stronger claim. A2 asks
that the expand rung stop rescanning the whole map per accepted order and that the profile's `ownedTiles` and `parseKey`
self time collapses; both are achievable with the fallback in place.

Evidence: `plan.md` section 2's `src/core/expansion.mjs` row, against section 3's A2 bullet ("`expansionCost` no longer
calls `ownedTiles`"), and D-002's own sentence about the fallback. The call the fallback keeps is the one at
`src/core/expansion.mjs:18` (`const owned = ownership.ownedTiles(playerId);`), which a conditional read leaves in the
file for `git grep` to find.

Proposed fix: state A2's evidence in the criterion's words and name the fallback instead of denying it.

1. `git grep -n tilesInOrder src/core/ai.mjs` returns nothing inside the rung at `:269-295`, which is the criterion's
   first half.
2. Say that the only `ownedTiles` call left in `expansion.mjs` is the fallback branch, and show in the round that the AI
   path never takes it: the AI's ownership is `createOwnership()`'s, which carries `ownedIndex`, so one line of evidence
   says so rather than the plan asserting the call is gone.
3. Keep the before/after profile figures section 3 already plans: `ownedTiles` and `parseKey` self time in the scan
   collapsing is the second half of the criterion, and it is measurable whether or not the fallback exists.

## Architect response

Accepted. The plan promised a grep the fallback makes false, and the honest version is the one the criterion actually
asks for.

Section 3's A2 bullet now says: `git grep -n tilesInOrder src/core/ai.mjs` returns nothing inside the rung at
`:269-295`; the only `ownedTiles` call left in `expansion.mjs` is the fallback at `:18`, which D-002 keeps deliberately,
and the round shows in one line that the AI path never takes it because the AI's ownership is `createOwnership()`'s and
carries `ownedIndex`; and the before/after profile figures stand either way. The fallback is not dropped - D-002's risk,
a hand-built ownership object that throws, is real and stays avoided.

Reviewer resolution (round 2, plan at `07bde6d7d4`): RESOLVED - section 3's A2 now states the criterion's own evidence
and names the fallback instead of denying it: `git grep -n tilesInOrder src/core/ai.mjs` returns nothing inside the rung,
the only `ownedTiles` call left in `expansion.mjs` is the fallback at `:18`, and the round shows in one line that the AI
path never takes it because `createOwnership()`'s ownership carries `ownedIndex`, with the profile figures standing either
way. The fallback stays, so D-002's risk - a hand-built ownership object that throws - stays avoided.
