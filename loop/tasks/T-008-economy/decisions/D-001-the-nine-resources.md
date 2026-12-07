# D-001 - The nine resources, where each comes from, what it funds, and which store owns it

Revision 2, 2026-12-07, answering O-1 and O-3.

**Decision.** A nation's income is a sum over the tiles it owns of a per-tile yield, and the yield is
a pure function of that tile's own `terrain`, `population` and `resource`. The nine resources are the
design document's section 7.1 list. One table, exported frozen from `src/core/economy.mjs`, states
each resource's tile field, rate, terrains and what it funds; the table below is the same table in the
form the A4 test parses, and the test asserts the two are equal.

```json
{
  "population": { "stock": true, "funds": "labour" },
  "gold":       { "field": "population", "rate": "tax", "terrains": null, "funds": "financing" },
  "food":       { "field": "population", "numerator": 1, "denominator": 3, "terrains": ["plains", "forest", "river"], "funds": "population" },
  "iron":       { "field": "resource", "numerator": 1, "denominator": 1, "terrains": ["mountains"], "funds": "industry" },
  "minerals":   { "field": "resource", "numerator": 1, "denominator": 2, "terrains": null, "funds": "development" },
  "oil":        { "field": "resource", "numerator": 1, "denominator": 1, "terrains": ["desert"], "funds": "fuel" },
  "energy":     { "field": "population", "numerator": 1, "denominator": 8, "terrains": null, "funds": "running facilities" },
  "uranium":    { "field": "resource", "numerator": 1, "denominator": 1, "terrains": ["mountains"], "minimum": 9, "funds": "special technologies" },
  "research":   { "field": "population", "numerator": 1, "denominator": 12, "terrains": null, "funds": "technology" }
}
```

**How a rate is read, and what a stock row is.** A row with a `numerator` and a `denominator` is a
yield: a tile yields `floor(field * numerator / denominator)` when its terrain is one of `terrains`
(or `terrains` is null, meaning any terrain), and only when the field is at least `minimum` if a
minimum is stated. A row with `"stock": true` is **not a yield** - it is a quantity the tiles already
carry, and its value for a nation is the sum of that field over the tiles the nation owns. `gold` has
neither: its rate is the tax level's, from D-002, so a tile yields `floor(population * tax.gold /
100)`. The A4 parser therefore reads exactly seven yield rows (food, iron, minerals, oil, energy,
uranium, research) plus gold's tax rate, and skips the stock row.

**Which store owns each resource - A1's balance.** There are three stores and each resource has
exactly one owner:

| Resource | Owner | What A1's "the balance it holds" means |
|---|---|---|
| gold | the ledger (`src/core/ledger.mjs`) | `balanceOf(playerId)` |
| population | **the tiles** | the sum of `population` over the tiles the nation owns |
| the other seven | the treasury (`src/core/economy.mjs`) | the treasury's counter for that player |

Population has no counter anywhere. `stocksOf` computes it from the map every time it is asked, so it
cannot drift from the tiles, and the treasury's `debit` refuses a `population` cost with the reason
"population is not spent by this module; T-012 says where a recruited man comes from". That is the
same rule D-003 applies to gold, one resource over: a resource has one home, and the other places read
it.

**Why these sources.** The map already carries exactly three facts per tile - terrain, population and
resource value - and T-001 made the map immutable, so every resource has to come out of those three
rather than out of new map data. The terrain table's own ranges (`src/core/map.mjs`: plains 6-14
population, forest 2-8, mountains 0-2 population and 4-12 resource, desert 0-3 population, river 4-10)
make the sources fall out: population is what feeds gold, food, energy and research; the resource
value is what feeds iron, minerals, oil and uranium; and the terrain decides which of those a tile can
produce. That is also why the nine are not equally distributed: mountains give iron and, at resource 9
or above, the map's only uranium; desert gives the only oil; the fertile terrains give the food.

**Why per-tile floors and not one floor of a sum.** A nation's income is
`Σ over its tiles floor(tile field * n / d)`. Summing per-tile floors keeps income exactly additive
over disjoint territory, which is what A2's "twice the same land earns twice as much" rests on: a
floor of the sum would not be, and the test would have to pick populations where the rounding happens
to work out. The price is real and is measured below: per-tile floors cost a nation about a third of
what the same rate applied to its total population would give, because a tile with two people pays
nothing.

**Upkeep**, from the same table's second half, and section 12.1's rule that a bigger state costs more
to administer:

```json
{
  "gold": { "perTile": 1, "perTileDivisor": 2, "perPopulation": 1, "perPopulationDivisor": 100 },
  "food": { "perTile": 0, "perTileDivisor": 1, "perPopulation": 1, "perPopulationDivisor": 10 }
}
```

Upkeep is `ceil(tiles * perTile / perTileDivisor) + ceil(population * perPopulation /
perPopulationDivisor)`, so it is not a sum over tiles and it is not additive: it is the cost of
running the state, and a state twice the size pays less than twice as much at the tile term, which is
what the ceilings do. A2's doubling is therefore asserted on `nationYield`, the gross income, and not
on `nationIncome`; doubling a nation of 40 tiles and 222 people doubles the gold yield and takes the
gold upkeep from `ceil(20) + ceil(2.22) = 23` to `ceil(40) + ceil(4.44) = 45`, not 46.

**The opening position, measured on the demo map.** Revision 1 claimed "gold in the hundreds against
an upkeep in the tens" and that was false; O-3 caught it. These are the numbers at D-002's rates
(25/40/55 percent), measured from `demoWorld(DEMO)` - seed 7, 24x18, two nations of 40 tiles each - by
summing the tiles each nation owns with the formulas above. The script is reproducible from the
formulas; the reviewer's independent measurement of the same two territories at 10/15/22 percent gave
`floor(222 * 0.10) = 22`, which is the rate applied to the population *total*; per-tile floors give
`6/19/32` at those rates, and that difference is the rounding discussed above.

| Nation | Tiles | Population | Gold low / medium / high | Gold upkeep | Gold net low / med / high | Food yield | Food upkeep |
|---|---:|---:|---|---:|---|---:|---:|
| p1 | 40 | 222 | 39 / 70 / 104 | 23 | +16 / +47 / +81 | 57 | 23 |
| p2 | 40 | 251 | 51 / 85 / 125 | 23 | +28 / +62 / +102 | 69 | 26 |

All three levels are solvent on the opening position, the low level included, and the low level still
leaves sixteen gold a step. The rest of the nine on that territory, same method: p1 iron 62, minerals
86, oil 0, energy 11, uranium 46, research 6; p2 iron 52, minerals 62, oil 3, energy 19, uranium 31,
research 7. Oil is 0 for p1 because p1 owns a single desert tile and that tile's resource is 0 - the
resource is scarce and geographically spread, which is section 12.1's own rule.

**The budget this hands to T-009.** A first building has to be affordable on the opening position, or
T-014 is not playable. The record therefore states the budget: **T-009's first building should cost no
more than 40 gold**, which the medium level raises in one step (`+47`) and the low level in three
(`+16` a step). That is a constraint T-009's plan has to meet, not a number this task sets for it, and
if T-009 needs a different figure it says so in its own record and re-measures against this table.

**The numbers are a starting point.** Section 12.5 of the design document calls its own figures
"design values we start with and then test", and these are in the same spirit. The balance pass is not
this task.
