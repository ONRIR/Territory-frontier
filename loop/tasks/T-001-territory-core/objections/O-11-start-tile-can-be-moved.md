# O-11 - A start tile can be moved to any unowned tile, so a player with no tiles can place their first tile anywhere

Status: OPEN
Raised by: reviewer
Round: 2
Target: code
Candidate: 7f0388338ea346d3a1395a39079ff2ce63e3f1e3
Severity: major

Reason: The approved plan names the behaviour in its own test list - "a start tile can be set
once, and is refused if another player claimed it" (plan.md, A9) - and the acceptance mapping
points A9 at that test by name. `setStart` implements only the second half. It refuses an owned
tile, a water tile, an off-map tile and a tile that is another player's start, but a second call
for the same player overwrites the first silently: `starts.set(playerId, k)` has no guard for
`starts.has(playerId)`. So a player can move their designated start tile to any unowned land
tile, for free, as often as they like. The rule that only a start tile escapes the adjacency
requirement (A9, D-007) then protects nothing: a player who owns no tiles can relocate their
start across the map and take their first expansion there, at the ordinary first-tile price. The
start tile is the one tile whose position the game lets a player choose, and the code lets them
choose it again at the moment it pays off. The plan's named test passes only because it re-sets
the *same* tile for the same player and then has a second player take a different tile; it never
asks the same player for a second, different tile, which is the case its own name claims to
cover. Nothing in "What changed after approval" records this behaviour as an owner decision.

Evidence: `src/core/ownership.mjs`, `setStart`: the only refusals are `not on the map`, `water`,
`already owned by <player>` and `already <other>'s start`; the write is
`starts.set(playerId, k)` with no check for an existing start of the same player.
`tests/unit/ownership.test.mjs` "a start tile can be set once, and is refused if another player
claimed it" calls `setStart('p1', a)` twice with the same tile `a` (the comment says "the same
player setting the same tile again is fine") and never a different tile for `p1`.
Reproduced on the candidate, 9x7 map seed 7:
`setStart('p1', {-3,6})` -> `{ok: true}`; `setStart('p1', {8,1})` -> `{ok: true}`, and
`startOf('p1')` now reports `8,1`, sixteen tiles away; `expand` for `p1` (owning nothing) into
`8,1` -> `{ok: true, cost: 10, balance: 90}`.
Proposed fix: Refuse a second start for the same player when the tile differs, e.g. in
`setStart`, before the write: `if (starts.has(playerId)) { const held = starts.get(playerId); if (held !== k) return { ok: false, reason: \`${playerId} already has start ${held}\` }; }` - re-setting the same tile stays a no-op that succeeds. Extend the named test with the case its name promises: after `setStart('p1', a)`, `setStart('p1', b)` is refused with a reason mentioning `p1`'s existing start, `startOf('p1')` is still `a`, and the serialized state is byte-identical before and after; then assert that a first expansion into `b` is refused as non-adjacent while one into `a` succeeds. Record the rule in D-007 section 1 if you would rather change the behaviour than refuse it, but the plan and the acceptance mapping currently promise "set once" and the code does not do it.

## Architect response
(written by the Architect - do not edit it)
