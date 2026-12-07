# D-004 - Supply in a fight, and what a big army pays

Status: decided. Rev 1, 2026-12-07.

## Context

S is a factor in the formula. T-010 already owns supply: `supplyAt(state, q, r)` returns 10 to 100 for a
tile, derived from distance to the nearest supply hub, and its tests fix that behaviour. Section 12.2's
first line is "a big army needs more supply" - so the size of the force has to reach S, or the sentence
is not implemented anywhere.

## Decision

Each side's S is the tile it stands on, less its own bill:

```
raw  = supplyAt(state, tile) + 10 x supplyUnits
S    = clamp(raw - demand, 25, 100)
demand = sum over the force's non-supply units of count x supplyDraw
```

The defender stands on the contested tile; the attacker stands on the tile it attacks from, which is
where its supply line actually runs. A supply unit draws nothing and gives 10 back. The floor is 25, argued in
D-008: a starved army fights badly but never at zero. Twenty-three is the smallest floor at which the forty
still beat the six - the boundary its arithmetic gives - and 25 is chosen above it for the 1.108x margin.
A lower floor would make supply a trump card, which section 4.2's "not always" argues against.

## Why

- **One supply function.** S reads `supplyAt` and nothing else. A fight that computed its own supply
  would be a second answer to the same question, and T-010's tests would stop meaning anything.
- **The army's size is in the arithmetic.** Forty tanks draw 120 and fight at the floor of 25 even on a
  perfect tile; six infantry draw 6 and fight at 94. That is section 12.2's first line, as a number.
- **The supply unit has a job.** It is the only way to buy S back, 10 per unit, and it is the only unit
  whose value is entirely in another unit's factor. A player who fields a horde without it starves.
- **A floor, not zero.** A zero S would collapse the product and be indistinguishable from a bug; the
  exact floor is a balance number, not a supply fact, and D-008 derives it.
- **The attacker's tile, not the contested tile.** An attacker far from home should be the one paying for
  it; letting both sides read the contested tile would make an invasion of good ground cheap for the
  invader, which is backwards.

## Consequences

`supplyFactor(state, tile, force, role)` in `combat.mjs`, which calls `supplyAt`. The real signature is
`supplyAt({ map, ownership, buildings, playerId, tile })` - the shorthand `supplyAt(state, tile)` used in
this record is prose, and the code round must call the object form with the nation whose land the supply
line runs through. A3's scenario depends
on it: the supplied force fights at 94, the unsupplied one at 25.
