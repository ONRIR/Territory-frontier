# D-007 - `recruit` and `move`: shapes and refusals

Status: decided. Rev 1, 2026-12-07.

## Context

The task adds `recruit` and `move` to T-011's command list. T-011's D-004 fixed the shape rules: one
closed form per command, refusals decided in a stated order before any write, and a malformed line is
refused as `malformed:` with nothing applied. T-008's economy note says "T-012 says where a recruited man
comes from" and the map is immutable, so population cannot be debited.

## Decision

```
recruit <player> <q>,<r> <type> <count>                    recruit 5
move <player> <q>,<r> <toQ>,<toR> <type> <count>            move 6
```

The field that carries the unit type is `unit`, not `type`: `type` is the command's own type, the same
reason `build` carries `building`. The line is unchanged by that - `recruit p1 3,4 infantry 2` - and so is
the token count.

The tile is one token, the way every other command in the repository writes it - `expand p1 3,4` is three
tokens and `build p1 3,4 warehouse 2` is five, both counting the command word - so `move p1 3,4 5,6
infantry 2` is six and `recruit p1 3,4 infantry 2` is five. Both counts include the command word, which is
how T-011's token map counts.

**`recruit` refusals, in this order**: malformed token count; unknown type; non-positive or non-integer
count; the tile is not on the map or is water; the player does not own the tile; the tile's population
is below `count` (the population ceiling: recruits come out of the tile's people, and the map is
immutable so it is a ceiling, not a debit); the player cannot pay `cost x count` through the economy's
all-or-nothing spend. The first failing check refuses and nothing is written.

**`move` refusals, in this order**: malformed token count; unknown type; non-positive count; either tile
off the map; the source tile is not the player's or holds fewer than `count` of that type; **the
destination classified first** - water is refused, unowned land is refused because taking it is
`expand`'s job; and then the limit that governs the move that destination implies:

| Destination | Limit | Resolves as |
|---|---|---|
| the player's own tile | distance <= speed | the units join the stack |
| another nation's tile at distance 1 | distance <= speed | an attack (D-006) |
| another nation's tile beyond 1 hex | distance <= range, speed irrelevant | a bombardment (D-006) |
| water | refused | - |
| unowned land | refused | `expand`'s job |

A type whose range is 1 can never bombard. Artillery is the case the rule exists for: speed 1, range 3, so
it cannot walk two hexes but it can shell two hexes.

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
- **The destination decides which limit applies**, because speed and range answer different questions:
  speed is how far a unit can walk, range is how far it can shoot. Checking speed first refused every
  bombardment artillery exists for, which R-0-plan caught as O-1.

**Joining a stack.** A move onto the player's own tile merges into the record already there, and so does
the group that advances onto a captured tile. The merged record's points are the count-weighted average of
the two, floored, because the byte form allows one record per tile and type (T-011's D-005) and a joined
stack has to state one experience rather than keep two.

**What advances.** On a capture the group that occupies the tile is what survived the fight, not the count
that was ordered forward: `min(count, survivors)`. A capture by a group that was wiped out takes the tile
and puts nobody on it.

## Consequences

`army.mjs` owns `recruit(state, cmd)` and `move(state, cmd)`; `commands.mjs` gains the two types, their
token counts, and their serialisation; `simulation.mjs` routes them.
