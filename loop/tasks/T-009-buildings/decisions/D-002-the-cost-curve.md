# D-002 - The cost curve, one closed form

Revision 2, 2026-12-07, answering O-1: the record gave two ladders computed two different ways and the
code had to guess. **The closed form is normative and is what the code runs**:

```
cost(type, level) = ceil(base(type) * 3^(level-1) / 2^(level-1))     for level 1..5, integers only
```

`src/core/buildings.mjs` computes exactly that (`costOf`), and the A2 test walks the closed form
independently for every type and every level rather than calling the module's helper.

```json
{
  "city": 30, "factory": 35, "iron-mine": 30, "oil-refinery": 45, "power-plant": 30,
  "harbour": 50, "rail-station": 40, "airport": 60, "research-centre": 40,
  "warehouse": 30, "trade-centre": 45, "command-centre": 55
}
```

**The ladders the closed form produces**, cheapest and dearest base, which the A2 test asserts by name:

- base 30 (city, iron mine, power plant, warehouse): **30, 45, 68, 102, 152**
- base 60 (airport): **60, 90, 135, 203, 304**

Revision 1 showed 305 for base 60 because it had computed that ladder with the recursion
`cost(L) = ceil(cost(L-1) * 1.5)`, which diverges from the closed form at eleven of the twelve bases. The
recursion is not what the code does and is no longer in the record.

**What a level-5 building costs, in two different senses** - revision 1 conflated them:

- the **price of the last level** is `cost(5) = base * 5.0625` (rounded up): 152 for base 30, 304 for
  base 60;
- the **total spent to reach level 5** is `cost(5)` itself - 152 for base 30, 304 for base 60 - because
  every step above the first is priced as the difference between two levels, so the prices telescope:
  `cost(1) + (cost(2)-cost(1)) + ... + (cost(5)-cost(4)) = cost(5)`. Summing the five full prices would
  be a different number (about `base * 13.19`) and is not what a player pays. The A2 test asserts the
  real total by upgrading a city from 1 to 5 and comparing the gold spent with `costOf('city', 5)`.

**Where the numbers come from.** T-008's D-005 measured the opening position (40 tiles, 222 population,
gold upkeep 23, surplus +16 / +47 / +81 a step at the three tax levels) against a 16-to-20-step match and
set the budget this task inherits: a first building at 30 gold or less. The cheapest four bases are 30
and the dearest is 60, so:

- a first building is affordable in step 1 at the medium level and step 2 at the low level;
- a player buying three to five buildings across a match spends 90 to 600 gold at level 1 to 3, a
  fraction of what it earns and enough to be a choice.

**The 30-120 band is the entry price, not the ceiling.** T-008's budget named 30 to 120 for a building
purchase; that is the price of a *new* level-1 building, and the record said "buildings at 30 to 120"
without saying so. Upgrades deliberately run past it: a level-5 building costs 152 to 304 to complete,
which is the "progressively more expensive, with a real return" that section 7.3 asks for. A player who
wants a level-5 airport is making a decision worth a third of its match income, which is the point.

**The upgrade path is the same curve.** Upgrading from level `L` to `L+1` costs `cost(L+1) - cost(L)`, so
the total spent to hold a level-5 building is exactly `cost(5)` and an upgrade is never cheaper than the
level below it. One number per (type, level), no second table.
