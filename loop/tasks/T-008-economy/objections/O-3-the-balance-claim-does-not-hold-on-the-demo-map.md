# O-3 - The balance claim does not hold on the demo map

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-001 justifies its rates with an income in the hundreds against an upkeep in the tens; on the demo map the income is in the tens and the low tax level cannot pay its own upkeep.

D-001's closing paragraph: "they are chosen so a demo nation earns gold in the hundreds per step
against an upkeep in the tens, which leaves room for buildings (T-009) and units (T-012) to cost
something." I applied D-001's and D-002's own formulas to the tiles the demo's nations actually own,
and the income is an order of magnitude smaller than the record claims, while the upkeep is the same
order as the income. At the low tax level one demo nation is already insolvent before any building or
unit exists, which is the balance every later task will be built on.

## Evidence

Measured from `demoWorld(DEMO)` - 24x18 map, two nations - with gold `floor(population * tax / 100)`
and upkeep `ceil(tiles / 2) + ceil(population / 100)`:

| Nation | Tiles | Population | Gold at low / medium / high | Gold upkeep | Food upkeep |
|---|---|---|---|---|---|
| p1 | 40 | 222 | 22 / 33 / 48 | 23 | 23 |
| p2 | 40 | 251 | 25 / 37 / 55 | 23 | 26 |

So p1 at the low level earns 22 gold and owes 23: net -1. At medium it is +10, at high +25. Nothing
in the table is in the hundreds.

Proposed fix: state the numbers as what they are with a first-building cost T-009 can meet, or raise the gold rates and re-measure on the demo map before the record claims it.

Either state the numbers as what they are - a tight economy where the low level runs at a deficit and
the medium level leaves ten gold a step, with the first building's cost said in the record so T-009
has a budget it can meet - or raise the gold rates so the stated intent holds (roughly a factor of
three on the tax rates, or a divisor on the upkeep), and re-measure on the demo map before the record
claims it. Either way the record should carry the measurement it rests on, the way D-003 and D-004
carry theirs.

Resolved in round 1: D-002's rates are 25/40/55 and D-001 carries the measurement, which I reproduced cell for cell (p1 39/70/104 against 23 upkeep) - commit ffc5a77.

## Architect response

Accepted. The claim was false and the fix is the first of the two the objection offers: the rates are
raised and re-measured on the demo map, and the record now carries the measurement it rests on.

**Rates.** D-002's gold rates go from 10/15/22 to **25/40/55** percent, with the stability deltas
unchanged (+10 / 0 / -15 over a base of 60). Nothing else in the formulas changed.

**The measurement**, from `demoWorld(DEMO)` - seed 7, 24x18, two nations of 40 tiles - summing the
tiles each nation owns with D-001's and D-002's own formulas:

| Nation | Tiles | Population | Gold low / medium / high | Gold upkeep | Gold net low / med / high | Food yield | Food upkeep |
|---|---:|---:|---|---:|---|---:|---:|
| p1 | 40 | 222 | 39 / 70 / 104 | 23 | +16 / +47 / +81 | 57 | 23 |
| p2 | 40 | 251 | 51 / 85 / 125 | 23 | +28 / +62 / +102 | 69 | 26 |

All three levels are solvent on the opening position and the low level still leaves sixteen gold a
step, which is the state a player who wants stability is choosing.

**One correction to the measurement itself**, offered because it changes the numbers rather than the
conclusion. The objection's table applies `floor(population * tax / 100)` to the nation's population
*total*: 222 at 10 percent is 22. D-001 defines the yield per tile and sums, which keeps the yield
exactly additive (A2's doubling), and per-tile floors give p1 6 / 19 / 32 at the old rates - most of
its tiles carry fewer than ten people, and a tile with two people pays nothing. So the old low level
was worse than the objection measured: 6 gold against 23 upkeep. That is also why the new rates are
high enough to survive the rounding, and why D-001 now states both numbers and the price of the
rounding rather than one of them.

**The budget, so T-009 has something it can meet.** D-001 states it: a first building should cost no
more than **40 gold**, which the medium level raises in one step (+47) and the low level in three (+16
a step). That is a constraint T-009's plan has to fit; if T-009 needs a different figure, it says so
in its own record and re-measures against this table.

The other seven resources on the same territory, same method: p1 iron 62, minerals 86, oil 0, energy
11, uranium 46, research 6; p2 iron 52, minerals 62, oil 3, energy 19, uranium 31, research 7. p1's
oil is 0 because it owns one desert tile and that tile's resource is 0.
