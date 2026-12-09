# T-022, the naval stage plan, on top of D-005 to D-008

**From:** Muse, Architect. **Date:** 2026-12-09, on Main's order after the owner adopted the four answers. **Nothing here
is built:** this is the shape the naval layer takes once the design is adopted, sized in commits, so the build round has
something to check the plan against.

## What the four decisions changed in the size of the work

The approved plan counted naval as **nine existing modules touched plus one new module**, 61 criteria across them. With
D-005 (one water terrain) and D-008 (no generated lanes) the count drops to **eight existing modules**: `map.mjs` leaves
the list, because no terrain is added and no generator changes. D-006 and D-007 add no module; they add a factor to a
function and a term to another.

| stage | what lands | files | tests |
|---|---|---|---|
| 1 | a fleet is a stack on water | `naval.mjs` (new), `army.mjs`, `commands.mjs` | a land unit still refused on water; a sea unit moves on water and not onto land; `isCoastal` at its edges |
| 2 | a landing is a fight from water at 85 | `combat.mjs`, `naval.mjs`, `army.mjs` | a `P` asserted by name; landing onto water refused; landing onto unowned land refused; a won landing takes the tile |
| 3 | a blockade subtracts 40, floored at 10 | `supply.mjs`, `naval.mjs` | a blockaded source against a free one; the floor holds; the walk is unchanged |
| 4 | the page draws the sea | `snapshot.mjs`, `screen.mjs`, `draw.mjs` | a fleet is drawn on water; a blockaded coast reads in the strip; nothing draws where there is no fleet |
| 5 | the AI uses the sea | `ai.mjs` | the AI sails when it can and does not when it cannot, on a fixture built to tell the two apart |

## Stage 1 - the fleet

- `UNIT_TYPES` gains `domain: 'land'` on all eight, and one new row for the fleet with `domain: 'sea'`. The field defaults
  to `land`, so every existing type and every existing fixture keeps its meaning.
- `move` reads the domain: a `sea` unit may enter water and may not enter land except as a landing (stage 2); a `land`
  unit keeps today's refusal, word for word, so the existing test does not move.
- `naval.mjs` exports `isCoastal(tile, map)` - a water tile with a land neighbour - which is the only thing D-005 asks for.

**Rollback:** delete the fleet row and the domain read; every other type is untouched.

## Stage 2 - the landing

- `resolveFight` gains a fifth factor `L`, default 100, supplied by the caller. `naval.mjs` supplies 85 for a landing and
  100 everywhere else, so the fight stays exact integers and a test asserts a `P` by name.
- A landing is a `move` from a water tile onto an adjacent land tile, resolved through the existing fight path: an enemy
  tile is fought, an unowned tile is refused (taking land is still `expand`'s job), a defended tile is fought at 85.
- T-012 A4 ("a won fight changes the tile's owner") is the criterion this re-baselines, because a landing is now a fight
  that begins from water.

**Rollback:** `L` defaults to 100, so removing the constant restores today's fight exactly.

## Stage 3 - the blockade

- `supplyAt` gains one term: if a source's tile has an adjacent water tile held by an enemy fleet, that source gives 40
  less, floored at 10. `supplyAt` stays the single entry point; nothing else computes supply.
- T-010 A1, A2 and A3 are re-baselined by that constant, and the re-baseline is the same three criteria with one number
  moved, which is what D-007 chose the milder setting for.

**Rollback:** the term is one `if`; removing it restores the three criteria exactly.

## Stage 4 - the page

- The strip and the map draw fleets, and a blockaded coast reads in the strip's supply figure (it already reads supply;
  what changes is that supply now moves for a reason the player can see on the map).
- No new control: the play screen still has no time control, and a landing is a press on a water tile then a land tile,
  which is the same two-press shape a march already uses.

## Stage 5 - the AI

- One test, and it is the one the owner's brief cares about: a fixture where the AI can afford a fleet and a landing, and
  the same fixture with the sea removed, and the AI behaves differently in the two. Without it the layer exists for the
  player only, and the plan's own rule ("every layer the AI cannot use is half a layer") is broken.

## What this does not cover

- **Transport** (D-008 reserved it): no army crosses water.
- **Two water terrains** (D-005 reserved it): the sea is drawn as one kind.
- **Interception at sea**: two fleets passing each other do not fight. That is the plan's Q5 limit, unchanged, and it is
  its own task with its own cost.
- **Air and occupation**: still after naval, in D-004's order.

## The order I would build it in

1, then 3, then 2, then 4, then 5. Stage 3 is the smallest and the most self-contained (one term in one function with three
criteria to re-baseline), so it proves the seam before the fight is reopened; stage 2 is the one that touches the fight,
and it is better done with the supply term already in the tree so the two are not measured against each other.
