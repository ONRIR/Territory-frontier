# D-007 - The label's value is the leaderboard's value, and a test keeps them equal

Status: ACCEPTED - T-004-map-overlays reached DONE at candidate fc8ebc13, gate PASS (pass=117 fail=0, `loop/tasks/T-004-map-overlays/gate/gate-r1-main.log`)
Decided by: architect

A2 asks a label to carry "a value" without saying which. The number the player already sees for a
nation is the leaderboard's: population plus the resource sum over that nation's tiles, ranked
descending, from T-003's `snapshot.mjs`.

The overlay computes that number itself, from the same two fields, because `src/render/` may not
import `src/ui/`. Two copies of one formula are exactly how a label ends up disagreeing with the
leaderboard beside it, so the label test compares the two per nation and fails if they differ.

The nation's name comes from the caller (`nameOf`), for the same layering reason: `screen.mjs`
passes `nationName` from `snapshot.mjs`, so the fixed table of D-009 in T-003 is the only place a
name is decided.

The drawn text follows the same rule: `buildOverlay` takes a `formatValue` and `screen.mjs` passes
`formatValue` from `src/ui/format.mjs`, so the label prints `1.2K` by the same function the
leaderboard uses rather than by a second copy of it. The test asserts the label's number and its
drawn text against the leaderboard's row, and the page test asserts the label's name against the
name the leaderboard actually drew (O-4).
