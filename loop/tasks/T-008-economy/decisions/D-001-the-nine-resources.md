# D-001 - The nine resources, where each comes from and what it funds

**Decision.** A nation's income is a sum over the tiles it owns of a per-tile yield, and the yield is
a pure function of that tile's own `terrain`, `population` and `resource`. The nine resources are the
design document's section 7.1 list. One table, exported frozen from `src/core/economy.mjs`, states
each resource's tile field, rate, terrains and what it funds; the table below is the same table in the
form the A4 test parses, and the test asserts the two are equal.

```json
{
  "population": { "stock": true, "field": "population", "funds": "labour" },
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

**How a rate is read.** For each resource with a `field`, a tile yields
`floor(field * numerator / denominator)` when its terrain is one of `terrains` (or `terrains` is
null, meaning any terrain), and only when the field is at least `minimum` if a minimum is stated.
`gold` has no numerator of its own: its rate is the tax level's, from D-002, so a tile yields
`floor(population * tax.gold / 100)`.

**Why these sources.** The map already carries exactly three facts per tile - terrain, population and
resource value - and T-001 made the map immutable, so every resource has to come out of those three
rather than out of new map data. The terrain table's own ranges (`src/core/map.mjs`: plains 6-14
population, forest 2-8, mountains 0-2 population and 4-12 resource, desert 0-3 population) make the
sources fall out: population is what feeds gold, food, energy and research; the resource value is what
feeds iron, minerals, oil and uranium; and the terrain decides which of those a tile can produce. That
is also why the nine are not equally distributed: mountains give iron and, at resource 9 or above, the
map's only uranium; desert gives the only oil; the fertile terrains give the food.

**Why per-tile floors and not one floor of a sum.** A nation's income is
`Σ over its tiles floor(tile field * n / d)`. Summing per-tile floors keeps income exactly additive
over disjoint territory, which is what A2's "twice the same land earns twice as much" rests on: a
floor of the sum would not be, and the test would have to pick populations where the rounding happens
to work out.

**Population is a stock, not a yield.** `population` is read from the tiles (the sum of their
populations), not produced by this module. Growth, starvation and migration are a later task's; this
record says so here rather than shipping a zero that looks like a placeholder.

**Upkeep**, from the same table's second half, and section 12.1's rule that a bigger state costs more
to administer:

```json
{
  "gold": { "perTile": 1, "perTileDivisor": 2, "perPopulation": 1, "perPopulationDivisor": 100 },
  "food": { "perTile": 0, "perTileDivisor": 1, "perPopulation": 1, "perPopulationDivisor": 10 }
}
```

Upkeep is `ceil(tiles * perTile / perTileDivisor) + ceil(population * perPopulation /
perPopulationDivisor)`, so it is not a sum over tiles and it is not required to be additive: it is the
cost of running the state, and a state twice the size pays more than twice as much only at the
population term, which is the point of the rule.

**The numbers are a starting point.** Section 12.5 of the design document calls its own figures
"design values we start with and then test", and these are in the same spirit: they are chosen so a
demo nation earns gold in the hundreds per step against an upkeep in the tens, which leaves room for
buildings (T-009) and units (T-012) to cost something. The balance task is not this one.
