# D-004 - The snapshot is derived from the model, and its deltas say what they are

Status: PROPOSED
Decided by: architect

`buildSnapshot({ map, ownership, turn })` reads `map.tiles` and `ownership` and nothing else. Each
of the six resources is a documented weight sum over the tiles a player owns:

| Resource | Value | Per-turn delta |
|---|---|---|
| population | sum of `tile.population` over owned tiles | floor(population / 20) |
| money | sum of `tile.resource` over owned tiles | floor(resource sum / 10) |
| power | owned tiles on mountains and forest | count of owned mountain tiles |
| tanks | floor(population / 2500) | floor(population / 20000) |
| ships | owned tiles that touch water | count of owned tiles that touch water |
| planes | floor(mountain resource / 2) | floor(mountain count / 2) |

The weights live in one table in `snapshot.mjs` with a comment per row, and the tests recompute
two of them independently from the map rather than reading the table back.

The deltas are **production estimates, not history**: there is no turn history in the model yet,
so a delta is the change this build would produce per turn from the same tiles. Saying so in the
plan and in the module is the point. The alternative - a page of plausible constants that nobody
can trace to anything - would pass every test in this task and be exactly the kind of lie the
owner has called out before. The economy task owns the real numbers and will replace this table.

One condition, added at the orchestrator's direction on 2026-12-07, and it is part of this
decision rather than advice: **nothing in the UI may present a delta as a measured past value.**
No arrow that reads as "was X, now Y", no wording that implies a comparison with an earlier turn,
no history-shaped affordance of any kind - until the economy task replaces this table with real
history. The strip shows a value and a signed per-turn estimate, and the sign says which way the
estimate points, not what happened.
