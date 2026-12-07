# D-004 - Terrain table

Status: ACCEPTED - T-001-territory-core reached DONE at candidate 1efb98ab, gate PASS (pass=55 fail=0, `loop/tasks/T-001-territory-core/gate/gate-r3-main.log`)
Decided by: architect

Reason: The six terrains in the design (section 3) each carry three numbers that later systems
need: how hard it is to take (`difficulty`), how fast a unit crosses it (`movement`), and what
it yields (`population`, `resource`). Putting them in one exported table means the generator,
the cost function and the future economy all read the same numbers instead of each inventing
its own.

| terrain | difficulty | movement | population | resource |
|---|---|---|---|---|
| plains | 1 | 1 | 6..14 | 0..4 |
| forest | 2 | 2 | 2..8 | 2..8 |
| desert | 3 | 2 | 0..3 | 0..2 |
| mountains | 4 | 3 | 0..2 | 4..12 |
| river | 2 | 1 | 4..10 | 1..5 |
| water | 3 | 3 | 0 | 0..3 |

`water` is the design's island/ocean tile: it cannot hold population, and naval movement
(section 5) will use it later. It is generated as a distinct terrain rather than a null so
that ownership and rendering have one shape to handle.

Alternatives considered: per-terrain classes (unnecessary for six rows of data); random
difficulty (untestable monotonicity).

Consequences: these numbers are balance, not physics, and they are the first thing to tune.
