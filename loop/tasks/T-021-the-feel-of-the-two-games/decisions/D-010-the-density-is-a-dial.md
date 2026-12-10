# D-010 - the map's density is 72x54, and it is a dial beside the others

Status: PROPOSED
Decided by: architect

Reason: on 2026-12-10 the owner set a target cell density of **72x54, 3,888 hexes**, and said in the same breath that the
density must be a changeable constant and not a buried number. Today it is buried: `MATCH_SETUP` at
`src/core/match.mjs:19` carries `width: 24, height: 18` - 432 cells - as a literal inside an object the harness imports.
So the density becomes two dials in `src/core/dials.mjs` (D-006), `MAP_WIDTH = 72` and `MAP_HEIGHT = 54`, `MATCH_SETUP`
reads them, and the guard test that fails if a dial is declared anywhere but `dials.mjs` covers both names. A second test
holds the consequence he would want checked: `MAP_WIDTH * MAP_HEIGHT === 3888`, and a cell is 393 / 72 = 5.5 pixels wide
on the phone's 393-pixel viewport, which is the number the drawing budget in 2.5 and stage 6 are measured against.

Two dials and not one `TARGET_CELLS = 3888`: the shape is part of the look. 72x54 keeps the portrait aspect the phone
shows; a single total would let a change to it produce a map nobody chose.

Why it matters beyond a number: at 432 cells a step with no orders costs 2.17 ms and a full redraw 13.39 ms on this box;
at 3,888 the same step costs 3.22 ms and the redraw 70.16 ms, and a step carrying the AI's own order set costs 124.85 ms
because it pays `expansionCost` once per claim (D-011). The density is therefore the reason the step's cost has a target
and a phone measurement of its own, and the reason the drawing's redraw rules matter.

Alternatives considered: **(a) leave the density in `match.mjs` and pass it at match creation** - rejected: it is the same
buried number with an extra parameter, and the owner asked for a constant he can change. **(b) derive the density from the
viewport** - rejected: the map's size would then depend on the device, and a match would stop being reproducible from
`(seed, log)` alone. **(c) one `TARGET_CELLS` with the shape chosen at build time** - rejected above: the shape is part of
the look and it is his.

Consequences: every measurement in this plan taken at 432 cells stays as the reference for the old density, and the plan's
budgets are stated at 3,888 because that is the density he is buying. Nothing in `hex.mjs` or `map.mjs` changes - the map
already takes a width and a height - so the density is two constants and one import.
