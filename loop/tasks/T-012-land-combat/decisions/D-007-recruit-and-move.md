# D-007 - `recruit` and `move`: shapes and refusals

Status: decided. Rev 1, 2026-12-07.

## Context

The task adds `recruit` and `move` to T-011's command list. T-011's D-004 fixed the shape rules: one
closed form per command, refusals decided in a stated order before any write, and a malformed line is
refused as `malformed:` with nothing applied. T-008's economy note says "T-012 says where a recruited man
comes from" and the map is immutable, so population cannot be debited.

## Decision

```
recruit <player> <q> <r> <type> <count>      expand 3, upgrade 3, build 5 -> recruit 6
move <player> <q> <r> <toQ> <toR> <type> <count>   move 7
```

**`recruit` refusals, in this order**: malformed token count; unknown type; non-positive or non-integer
count; the tile is not on the map or is water; the player does not own the tile; the tile's population
is below `count` (the population ceiling: recruits come out of the tile's people, and the map is
immutable so it is a ceiling, not a debit); the player cannot pay `cost x count` through the economy's
all-or-nothing spend. The first failing check refuses and nothing is written.

**`move` refusals, in this order**: malformed token count; unknown type; non-positive count; either tile
off the map; the source tile is not the player's or holds fewer than `count` of that type; the distance
exceeds the type's speed; the destination is unowned land (that is `expand`'s job) ; the destination is
water. A move to the player's own tile joins the stack there. A move to another nation's tile at distance
1 is an attack resolved by D-006; at distance greater than 1 it is a bombardment and the type's range must
cover the distance, otherwise the move is refused.

## Why

- **One closed form per command**, as T-011's D-004 requires: a fixed token count, and extra tokens are
  `malformed:` rather than ignored - the same defect R-1 caught in `parseCommandLine` for the earlier
  commands, fixed there and not reintroduced here.
- **Cost is charged through the economy, not by hand.** One purse, one spend function, one refusal
  reason. A recruit that wrote gold itself would be a second economy.
- **Population is a ceiling, not a debit.** The map and its population are immutable in this build; a
  ceiling keeps the army tied to the ground that feeds it without inventing a mutation T-001 forbids.
- **Unowned land is `expand`'s.** Allowing a move onto neutral ground would give the player two ways to
  take a tile with different rules, and `expand` already has the cost and the adjacency.
- **Distance is checked against speed before range**, so an artillery that cannot reach is refused
  rather than silently firing at range 1.

## Consequences

`army.mjs` owns `recruit(state, cmd)` and `move(state, cmd)`; `commands.mjs` gains the two types, their
token counts, and their serialisation; `simulation.mjs` routes them.
