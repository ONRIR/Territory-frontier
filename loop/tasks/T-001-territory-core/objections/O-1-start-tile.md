# O-1 - The designated start tile has no mechanism

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: blocker

Reason: A9 allows a player to take a tile that is "designated" as its start tile, and the plan repeats the rule ("the player has no tiles yet and the tile is that player's designated start tile"), but nothing in the plan or the four decisions says how a tile becomes designated, where that fact is stored, or what happens when a second player claims one. A rule with an undefined input cannot be implemented and cannot be tested, so A9 has no proving test.
Evidence: plan.md, Approach paragraph 4, and Acceptance mapping row A9 which maps only to `expansion.test.mjs` "adjacency". `grep -rn start loop/tasks/T-001-territory-core/plan.md loop/tasks/T-001-territory-core/decisions/` returns that one sentence. No decision file covers starts; D-003's refusal rules say "the player has no tiles and the target is their designated start" without defining designation.
Proposed fix: Name the mechanism in D-003 and give it an API: `Ownership.setStart(playerId, {q, r})` storing one start per player, refused if the tile is off the map or already claimed by another player's start, and `canExpand` returning `{ok: true}` only for that tile when the player owns nothing. Add a test: a player with no tiles is refused on a non-start tile with a reason, allowed on its start tile, and refused on its start tile once it owns something non-adjacent to it.

## Architect response
(written by the Architect - do not edit it)
