# O-1 - The designated start tile has no mechanism

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: blocker

Reason: A9 allows a player to take a tile that is "designated" as its start tile, and the plan repeats the rule ("the player has no tiles yet and the tile is that player's designated start tile"), but nothing in the plan or the four decisions says how a tile becomes designated, where that fact is stored, or what happens when a second player claims one. A rule with an undefined input cannot be implemented and cannot be tested, so A9 has no proving test.
Evidence: plan.md, Approach paragraph 4, and Acceptance mapping row A9 which maps only to `expansion.test.mjs` "adjacency". `grep -rn start loop/tasks/T-001-territory-core/plan.md loop/tasks/T-001-territory-core/decisions/` returns that one sentence. No decision file covers starts; D-003's refusal rules say "the player has no tiles and the target is their designated start" without defining designation.
Proposed fix: Name the mechanism in D-003 and give it an API: `Ownership.setStart(playerId, {q, r})` storing one start per player, refused if the tile is off the map or already claimed by another player's start, and `canExpand` returning `{ok: true}` only for that tile when the player owns nothing. Add a test: a player with no tiles is refused on a non-start tile with a reason, allowed on its start tile, and refused on its start tile once it owns something non-adjacent to it.

Reviewer resolution (round 1): RESOLVED - D-003 now carries the start-tile mechanism and its refusals, plan rule 4 uses it, and A9 maps to "a player with no tiles may expand only onto its start tile", "a player with no start tile can never expand" and "a start tile can be set once, and is refused if another player claimed it" (plan.md revision 2, test plan and acceptance mapping).

## Architect response
(written by the Architect - do not edit it)

Accepted. The mechanism is now named, with an API and its refusals, in
`decisions/D-003-expansion-cost.md` under "Start tiles": `Ownership.setStart(playerId, {q, r})`
records one start per player and is refused if the tile is off the map, is water, or is already
another player's start; `startOf(playerId)` returns it or null; a player with no start can
never expand and `canExpand` returns a reason saying so instead of falling back to adjacency.

The plan's rule 4 now reads: if the player owns no tiles, the target must be that player's
designated start tile; otherwise it must be adjacent to a tile the player owns.

Three tests in `tests/unit/expansion.test.mjs` and one in `ownership.test.mjs`, by name in the
plan's test plan: "a player with no tiles may expand only onto its start tile", "a player with
no start tile can never expand", "a start tile can be set once, and is refused if another
player claimed it". A9 in the acceptance mapping now points at those by name, so the criterion
is no longer mapped to an adjacency test that could not exercise the start rule.
