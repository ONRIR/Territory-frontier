# D-008 - the cap stays one man per tile, and the area-linked ceiling is a dial beside it, not a second growth system

Status: PROPOSED
Decided by: architect

Reason: the owner's third point of 2026-12-10 is the cap at one man per tile for now, with an area-linked global cap
prepared as an alternative he can compare against. Two ceilings are being compared, and they must be the same size or the
comparison measures nothing: **one man per owned tile** is the total either way, and what differs is whether the men can
mass. So `GARRISON_CAP_MODE = 'per-tile'` keeps today's rule - a tile holds one, the army is spread by construction - and
`'area'` makes the nation's ceiling `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` men in total while letting a tile hold
up to `GARRISON_CAP_STACK_PER_TILE = 3`. At 150 tiles both ceilings are 150 men.

Three names and not one, which is what O-1 found wrong with the first version of this decision: it gave the area mode's
stack as `GARRISON_CAP_PER_TILE`, the same name the owner's rule fixes at 1. At 1 the area mode would be the per-tile rule
under another name, and at 3 the default would hold three men a tile, so the comparison measured nothing either way. The
three are `GARRISON_CAP_PER_TILE = 1` (the per-tile mode's ceiling, his number of 2026-12-09), `GARRISON_CAP_TOTAL_PER_TILE
= 1` (the area mode's men per owned tile) and `GARRISON_CAP_STACK_PER_TILE = 3` (the area mode's stack, read only when the
mode is `'area'`). The test that fails without the third name, and that O-4 corrected: **three** owned tiles, mode `'area'`, all three men on
one tile - the ceiling is 3, the stack is 3, the nation is exactly at its total, and the per-tile mode refuses the second
and third man on that tile. The first version of this paragraph said two owned tiles, which cannot work: with
`GARRISON_CAP_TOTAL_PER_TILE = 1` two tiles are a ceiling of 2, so three men on one tile is outside the total by
construction and the assertion would fail against correct code.

Why a dial and not a second system: the muster already has to answer "is there room" once per man raised, and both modes
answer it from the same two numbers - the nation's owned tiles and the men it already holds. A branch of two lines covers
both, so the alternative costs one constant, one branch and one test instead of a parallel implementation that could drift.
It also makes the comparison cheap for the owner: the demonstration can run the same match under both modes and show him
the two shapes of the same army, which is what "compare" means when the numbers are equal.

Alternatives considered: **(a) build only the per-tile cap and leave the alternative as prose** - rejected: a described
alternative is not a comparison, and the plan's own rule is that numbers come from runs. **(b) an area-linked ceiling with
no per-tile stack limit** - rejected: with no stack limit the whole army sits on one tile, which makes the fight formula
and the drawing meaningless before the comparison says anything. **(c) make the mode a per-match setting on the state** -
rejected for the same reason as D-006's settings object: it makes the outcome depend on data the replay log does not carry.

Consequences: `army.mjs`'s muster reads two dials instead of one, and the test suite runs the growth tests under both
modes, which doubles the growth tests' cases. The per-tile mode remains the default, so nothing the owner sees changes
until he asks for the other. If he picks the area mode later, the per-tile branch stays as the comparison and as the
rollback, and the irreversible part - the state field counting the nation's men - is the same field either way.
