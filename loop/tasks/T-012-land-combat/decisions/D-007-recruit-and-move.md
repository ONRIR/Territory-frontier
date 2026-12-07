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

## Clarification, 2026-12-07 (T-013 plan round, R-1's note 1)

R-1's review left one thing open that the destination table above does not say, and it is worth stating
in this record rather than in a later one: **a move onto an enemy tile that holds no units was refused** -
corrected on 2026-12-07, see the Correction at the end of this record, which supersedes the rest of this
section.

The table says an enemy tile at distance 1 is "an attack (D-006)", and D-006's `resolveFight` refuses a
fight with no defender. So the refusal comes from the fight, not from the move, and the tile cannot be
taken by any command: `expand` refuses a tile another nation owns and the move refuses the fight.

The state is reachable in two ways this build already produces: D-006 above lets a capture by a wiped-out
group leave the tile held with nobody on it, and T-008's D-004 lets a nation that cannot pay its upkeep
stop raising men while it still holds tiles. T-013 measured the consequence - a nation frozen on four
tiles with one gold, `controller null` at step 30 with the enemy on 397 of 400 land tiles
(`loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs`).

What fills the hole is T-013's decision record
`loop/tasks/T-013-ai-nation/decisions/D-007-an-undefended-enemy-tile.md`: the move takes an undefended
enemy tile, with no fight. That changes this engine's behaviour, so it needs the requester's yes; until
then the behaviour is the refusal described here, and this record says so instead of leaving a reader to
discover it from the code.

## Correction, 2026-12-07 (same day, after the T-013 plan round)

The Clarification above states the refusal as the rule. It is not the rule any more: the requester ruled
that **a move onto an undefended enemy tile takes it, with no fight and no casualties.**

His reason, and it is the one that decides it: the owner's win condition is one nation owning every owned
tile, so if an undefended tile can never be taken, map control is unreachable and the match cannot be
decided by the rule the owner set. The ruling is the requester's, in his message to the architect at
12:50 EET on 2026-12-07; T-013's D-007 records that provenance. A tile with nobody on it is a walk-in, not a battle. This record's destination table
already calls the move an attack, and an attack on nothing resolves as a capture.

So the table above was incomplete rather than wrong, and the hole it left is filled by the decision in
`loop/tasks/T-013-ai-nation/decisions/D-007-an-undefended-enemy-tile.md`, which is the record that
authorised the change and states what the code does: the enemy-at-distance-one branch splits on whether
the tile holds a unit record for its owner, a fight where it does, a capture where it does not.

T-012 is DONE and this record is not being reopened: the engine change lands in T-013's code round, which
is the task that found the hole, and this correction exists so the two records say the same thing.
