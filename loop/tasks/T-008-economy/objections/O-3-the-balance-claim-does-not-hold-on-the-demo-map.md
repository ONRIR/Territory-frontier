# O-3 - The balance claim does not hold on the demo map

Status: OPEN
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
