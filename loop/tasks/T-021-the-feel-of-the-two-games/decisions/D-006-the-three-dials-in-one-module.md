# D-006 - the march pace, the growth rate and the cap live in one module and nowhere else

Status: PROPOSED
Decided by: architect

Reason: the owner's first point of 2026-12-10 is that these three numbers become constants in one place that is easy to
change. Today they are not numbers in the engine at all - `GARRISON_CAP_PER_TILE` appears only in two documents,
`TILE_SECONDS_PER_MAN` only in the design document, and `MARCH_TICKS_PER_HEX` is arithmetic inside a proposal - so a
change to any of them would have to be found in prose and re-derived in code. `src/core/dials.mjs` becomes the one place:
`MARCH_TICKS_PER_HEX`, `TILE_SECONDS_PER_MAN`, `GARRISON_CAP_PER_TILE` with `GARRISON_CAP_STACK_PER_TILE`,
`GARRISON_CAP_MODE` and `GARRISON_CAP_TOTAL_PER_TILE` beside it, `AI_DECISION_SECONDS`, and `TICKS_PER_SECOND` and
`TICKS_PER_STEP` which each of them is measured in. Two names came after him: `MAP_WIDTH` and `MAP_HEIGHT`, his density of
72x54, because he asked for the density as a changeable constant and not a buried number (D-010). Eleven names in all. The
module exports constants and nothing else: no function, no state, no behaviour, so there is nothing in it to test beyond
its own values.

A test holds the rule rather than the numbers: it reads every file under `src/`, and fails if any of those eleven names is
declared anywhere but `dials.mjs`. That is what "one place" means when a reader checks it, and it is the difference
between a convention and a property. A second test asserts the arithmetic the owner's points imply - `MAP_WIDTH` hexes at
`MARCH_TICKS_PER_HEX` is about two minutes, one man per `TILE_SECONDS_PER_MAN` tile-seconds at 150 tiles is 0.5 a second,
`MAP_WIDTH * MAP_HEIGHT` is his 3,888 - so a dial moved without its consequence being thought about is a red gate, not a
quiet change.

Alternatives considered: **(a) keep the numbers in the modules that use them** - rejected: that is today's state, and it is
what makes a change a hunt through three files and two documents. **(b) a settings object on the state, loaded at match
start** - rejected for this task: it makes the numbers data, which means a replay's result depends on a file the log does
not carry, and the owner asked for constants he can change, not a configuration system. A `dials` object on the state may
be the right answer when there is a lobby; it is not the right answer for a plan whose first job is to make three numbers
findable. **(c) environment variables or query parameters** - rejected: the page opens from a file manager with no server
and the phone has no console, so a number the owner cannot see and set in the code is a number he cannot change.

Consequences: every module that needs one of the three imports it from `dials.mjs`, so `army.mjs`, `march.mjs`, `clock.mjs`
and `ai.mjs` gain one import each. A future per-match override has one obvious place to land. The dials module is a
dependency of almost everything, so it must stay pure constants forever - the moment it grows a function that reads the
state, it becomes a cycle in the import graph.
