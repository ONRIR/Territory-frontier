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
| `engineers` | 30 | 2 | 10 | 1 | 1 | 1 | 1 | fortifications |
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
- **Attack plus defence runs 5 to 24.** Infantry 14, tanks 24, artillery 15, recon 7, special forces 16,
  anti-air 13, supply 5, engineers 12. The cheap raw-combat types are worse overall, which is what makes a
  swarm a real strategy and a tank a real purchase; the two support types sit at the bottom of that range
  because their value is elsewhere, below.
- **The roles are in the numbers, not in prose.** Artillery has the longest range and the lowest
  defence; recon is the fastest and can see furthest; tanks have the highest attack; engineers and tanks hold the
  highest defence - 10 each, engineers for 30 gold and tanks for 50, which is the trade between holding
  ground cheaply and holding it with an attack; special forces sit between infantry and tanks at the same
  price as tanks, which is what "flexibility" costs; supply draws nothing and is the only unit that gives
  supply back.
- **The eighth attribute is experience, and it lives in D-005.** The table has seven columns: cost, attack,
  defence, speed, range, supply draw and upkeep. The eighth attribute section 4.1 names, the experience
  level, is a function of the unit's points, so it is D-005's table and the byte form carries it there.
- **Two types cannot do their named job yet, and this record says so rather than pretending.** Recon's
  "wider vision" needs fog of war, which does not exist; anti-air's job needs aircraft, which is RUN-003.
  Until then their values are raw attributes: recon is a fast cheap scout with a long range, anti-air is
  a defensive unit. A1 is satisfied by the table; the missing systems are named here so no later reader
  thinks vision is implemented.
- **No type is a strictly better buy, and for two of them the table is not where the value is.** Read as
  raw attributes the table has no dominated row: infantry are cheapest, recon fastest and longest-ranged
  for their price, supply draws nothing, engineers and tanks hold the highest defence - 10 for 30 gold and 10 for 50 -
  anti-air are the best defence for 40 with range 2, artillery the longest range, tanks the highest attack,
  special forces the best balance at 50. But two types are priced for their effect on a *factor*, not for those attributes:
  **supply** for S (D-004) and **engineers** for T (D-003, the +10 per engineer on a defended tile). Their
  attack and defence are deliberately poor, and a reader comparing columns alone would conclude engineers
  are a worse infantry. They are not: engineers are the only unit that raises the defender's terrain
  factor, and supply the only one that lowers a force's supply bill.

## Consequences

`src/core/army.mjs` owns `UNIT_TYPES` as a frozen object and `unitType(type)` returning `undefined` for
an unknown type, so every caller refuses rather than approximates. `nationUpkeep` takes `units`
optionally; absent, its result is byte-identical to T-008's.
