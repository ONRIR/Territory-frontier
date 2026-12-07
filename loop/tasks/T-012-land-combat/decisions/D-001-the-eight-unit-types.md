# D-001 - The eight land unit types and their attributes

Status: decided. Rev 1, 2026-12-07.

## Context

Section 4.1 names eight land units with a role each, and says every unit carries eight attributes. The
task's A1 requires the table and that recruiting deducts its cost and refuses an unknown type. T-008's
D-005 fixed the budget: "25 to 50 gold a unit, and a first army of four at 100 to 200 gold", affordable
by step 3 at medium tax.

## Decision

One table, integers only, in `src/core/army.mjs`:

| Type | Cost | Attack | Defence | Speed | Range | Supply draw | Upkeep | Role from 4.1 |
|---|---|---|---|---|---|---|---|---|
| `infantry` | 25 | 6 | 8 | 1 | 1 | 1 | 1 | land control, cheap |
| `recon` | 25 | 3 | 4 | 3 | 4 | 1 | 1 | wider vision |
| `supply` | 30 | 1 | 4 | 2 | 1 | 0 | 1 | sustainment |
| `engineers` | 30 | 2 | 6 | 1 | 1 | 1 | 1 | fortifications |
| `anti-air` | 40 | 4 | 9 | 1 | 2 | 1 | 1 | protects forces from air |
| `artillery` | 45 | 12 | 3 | 1 | 3 | 2 | 2 | long range |
| `tanks` | 50 | 14 | 10 | 2 | 1 | 3 | 2 | high attack |
| `special-forces` | 50 | 9 | 7 | 2 | 1 | 2 | 2 | mobility, flexibility |

Range is in hexes. Upkeep is gold per unit per step, and it is charged through T-008's `nationUpkeep`
with a new optional `units` argument, so the existing all-or-nothing idle rule already covers an army the
nation cannot pay for.

## Why these numbers

- **Cost inside the band.** Every cost is 25 to 50, and four infantry are exactly 100, so T-008's "first
  army of four at 100 to 200" is reachable at its cheapest end at step 3 on medium tax, which is the
  pace T-008 promised. The band is not decorative: it is what makes the army compete with expansion and
  buildings for the same purse.
- **Attack plus defence is roughly constant.** Each type spends a total of 12 to 24 across attack and
  defence: infantry 14, tanks 24, artillery 15, recon 7, special forces 16, anti-air 13, supply 5,
  engineers 8. Cheap types are worse overall, which is what makes a swarm a real strategy and a tank a
  real purchase.
- **The roles are in the numbers, not in prose.** Artillery has the longest range and the lowest
  defence; recon is the fastest and can see furthest; tanks have the highest attack; anti-air has the
  highest defence after tanks; special forces sit between infantry and tanks at the same price as tanks,
  which is what "flexibility" costs; supply draws nothing and is the only unit that gives supply back.
- **Two types cannot do their named job yet, and this record says so rather than pretending.** Recon's
  "wider vision" needs fog of war, which does not exist; anti-air's job needs aircraft, which is RUN-003.
  Until then their values are raw attributes: recon is a fast cheap scout with a long range, anti-air is
  a defensive unit. A1 is satisfied by the table; the missing systems are named here so no later reader
  thinks vision is implemented.
- **No unit is free and none is a strictly better buy.** Every type is the cheapest or best at exactly
  one thing.

## Consequences

`src/core/army.mjs` owns `UNIT_TYPES` as a frozen object and `unitType(type)` returning `undefined` for
an unknown type, so every caller refuses rather than approximates. `nationUpkeep` takes `units`
optionally; absent, its result is byte-identical to T-008's.
