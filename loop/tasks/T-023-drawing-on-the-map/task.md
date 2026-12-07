# T-023 - Drawing on the map: arrows, fronts and marks

**Requester:** the orchestrator operator (Main), at 18:29 EET on 2026-12-07, from the owner's direction.
**Depends on:** T-021 and T-022. **Position: last of the arc, in the owner's own order.**

## Why this task exists

The owner put drawing on the map - arrows, front lines, custom marks - with the extra systems, and put decoration
and menus last of all. It is the player's own voice on the board: the marks a commander makes to think, and the
front line he draws to explain a plan to himself.

## In scope

1. **An overlay, not a change to the map**: arrows, front lines and custom marks drawn over the map, with their own
   coordinates, so nothing in the map's geometry, ownership or borders moves.
2. **The interaction**: how a mark is made, moved and removed on a phone, in one gesture each, described before it
   is built.
3. **The cost**, in the same currency as T-021 and T-022, counted.

## Out of scope

- Palette and colour: the owner's decision, still open. Marks are drawn in the palette that exists until he decides.
- A new panel or a new arrangement: the marks live on the map.
- Anything that changes what the map itself draws.

## Rules that apply to this task

- The overlay carries its own coordinates and never mutates the state the engine steps.
- A plan and a cost first, like the rest of the arc.
