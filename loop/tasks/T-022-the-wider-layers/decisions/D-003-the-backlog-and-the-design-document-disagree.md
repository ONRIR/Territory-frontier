# D-003 - the backlog refused naval transport; the direction names sea lanes

**Task:** T-022. **Status:** recorded, unresolved. **Date:** 2026-12-09.

## What the two documents say

- `docs/design/ideas-2026-12-07-the-backlog.md` records the naval material - ports, naval transport among it - as
  refused on 20:08 EET on 2026-12-07, on the grounds that it is "a different game".
- `docs/design/game-design.md` names the systems priority as "military, economy, diplomacy, naval, air" and carries
  sections on naval and air; `task.md` for this task names "a deeper naval layer (fleets, landings, blockade, sea
  lanes)" as one of the owner's additions.

## The decision

**Recorded, not resolved.** The plan places the naval layer and asks Q8: are sea lanes the water tiles that already
exist (a rule), or a route the map generator must produce (a change to map generation, which is a bigger thing and
closer to the transport the backlog refused)?

## Why

The refusal is in the record and the request is in the task. One of them is older than the other, and the tree does
not say which governs - both are documents, neither is a rule the code enforces. The person who refused it and the
person who asked for it are the same person, and only he can say whether the refusal was about transport of *armies
across water* (which a landing still is) or about the naval layer as a whole.

## What it costs

One question in section 5. If the answer is "sea lanes are the water tiles that exist", the layer is a rule and the
cost in section 3 stands. If the answer is "sea lanes are generated routes", map generation is in scope and the cost
rises by `map.mjs`'s generator and the map tests.

## What would change my mind

Nothing in the tree. This one is the owner's.
