# D-004 - The snapshot is derived from the model, and its deltas say what they are

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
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

That sentence is required in `snapshot.mjs` itself, above the table, not only in this file: the
module is where the next person will read the numbers, and a disclaimer that lives only in a plan
is a disclaimer nobody reads at the point it matters.
