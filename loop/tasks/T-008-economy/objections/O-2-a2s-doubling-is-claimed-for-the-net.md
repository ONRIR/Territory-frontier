# O-2 - A2's doubling is claimed for a quantity the plan says is not additive

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: the test plan asserts that income doubles with doubled land, and the same plan defines income as yield minus a ceil-based upkeep that it says is not additive.

`plan.md`'s A2 test line: "income is additive over disjoint territory, so a nation owning twice the
same land earns twice as much gold at the same tax level." The same plan defines `nationIncome =
yield - upkeep`, and D-001 defines upkeep as `ceil(tiles * perTile / perTileDivisor) + ceil(population
* perPopulation / perPopulationDivisor)`, with the risks section saying it "is not a sum over tiles
and it is not required to be additive". Doubling the land doubles the yield exactly and leaves the
net short of double: with one tile and no population the upkeep is `ceil(0.5) = 1`, and doubling to
two tiles gives `ceil(1) = 1`, so the net goes from `gold - 1` to `2 * gold - 1`, which is not twice
`gold - 1`. The criterion is about the yield - "income and upkeep" are named separately in
`acceptance.md` A2 - so it is the plan's vocabulary that has to change, not the criterion.

## Evidence

- `plan.md`: "**A2**: ... income is additive over disjoint territory, so a nation owning twice the
  same land earns twice as much gold at the same tax level."
- `D-001`: the upkeep formula above, and "so it is not a sum over tiles and it is not required to be
  additive: it is the cost of running the state".
- Measured: p1 on the demo map has 40 tiles and 222 population, so its upkeep is `ceil(20) +
  ceil(2.22) = 23`; doubling its land gives `ceil(40) + ceil(4.44) = 45`, not 46.

Proposed fix: assert A2's doubling on nationYield and state in the plan and D-001 that the net is not additive because upkeep is a cost of running the state.

Say in the plan and in D-001 that A2's doubling is asserted on `nationYield` - the gross income the
tiles produce - and that the net is not additive because upkeep is a cost of running the state, with
the one-line arithmetic above as the reason. Name the A2 test for the yield so a reader of the test
cannot take it for the net.
