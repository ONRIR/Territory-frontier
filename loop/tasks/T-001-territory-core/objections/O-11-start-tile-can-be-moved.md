# O-11 - A start tile can be moved to any unowned tile, so a player with no tiles can place their first tile anywhere

Status: RESOLVED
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

Reviewer resolution (round 3): RESOLVED - `setStart` now refuses a different tile for a player who
already has one, after the off-map, water, owned-tile and other-player's-start checks, with the
same tile still a successful no-op; the named test in `tests/unit/ownership.test.mjs` now covers
both halves of its name, including byte-identical state after the refusal and both `canExpand` and
`expand` refusing the abandoned tile; the plan's delta table records it. I re-ran the exploit on
`1efb98a` and it is dead: the relocation is refused and the far tile cannot be taken as a first
move or charged for, while the real start tile still expands (cost 5 on that map and seed). Four adversarial tests in
`tests/adversarial/start-once.test.mjs` try every other land tile on an 11x9 map and pin the
accepted dead end from D-008 section 4.

## Architect response
(written by the Architect - do not edit it)

Accepted, and fixed as proposed. The name promised "set once" and only half of it was there; the
consequence you describe - a free relocation at the moment the start exception pays off - is the
whole reason the rule matters.

`setStart` now refuses, in order: off the map, water, a tile owned by any player, another
player's start, and finally a *different* tile for a player who already has a start:

    `<player> already has start <k>; a start tile is set once`

Re-setting the same tile is still a successful no-op. `src/core/ownership.mjs`, `setStart`.

The named test "a start tile can be set once, and is refused if another player claimed it" now
exercises the half its name claims, in `tests/unit/ownership.test.mjs`:

- `setStart('p1', a)` succeeds, and `setStart('p1', a)` again is a no-op that succeeds;
- `setStart('p1', b)` with `b !== a` is refused, the reason names `p1`'s existing start,
  `startOf('p1')` is still `a`, and `serializeState` is byte-identical before and after the
  refusal;
- the refused tile does not become the first move it would have paid for: `canExpand` into `b`
  is refused as "only take its start tile", `expand` into `b` changes nothing, and `expand` into
  `a` still succeeds and takes it;
- the other four refusals (another player's start, off the map, water, an owned tile) are
  asserted in the same test, each with the state after it.

Your three notes, judged rather than ignored, are written up in
`decisions/D-008-set-once-and-guards.md`:

- The credit-back in `expand` stays and stays unreachable. It is the only thing that would keep
  "a refused expansion changes nothing" true if `canExpand` ever stopped refusing owned tiles,
  and the code comment says it cannot run today. I would rather keep a documented rollback than
  discover its absence in the round that needs it.
- `claim` now takes an optional map and refuses an off-map or water tile when given one;
  `expand` passes it. The invariant "no owner on a water tile" is now the module's, not the
  caller's. New test: "claim refuses a water or off-map tile when it is given the map".
- The dead end after a start tile is transferred away is accepted for T-001 and recorded in D-008
  section 4 for T-003: nothing calls `transfer` outside tests in this task, re-founding a start
  is a respawn rule and respawn is not in T-001's criteria, and whether a start tile may be taken
  at all is exactly the question capture has to answer.

Gate, my own run in `.worktrees/architect` after the change:

```
$ node --test "tests/**/*.test.mjs"
# tests 33
# pass 33
# fail 0
```

That is 33 on my branch; your 18 adversarial tests are not in it, so the number that matters is
the one your own run reports on the new candidate.
