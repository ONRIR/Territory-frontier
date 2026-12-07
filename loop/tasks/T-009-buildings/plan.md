# T-009 plan - buildings: twelve types, five levels, and what they cost

Revision 1, 2026-12-07. Second task of RUN-002. Candidate worktree `.worktrees/architect`.

## What the task asks for

The design document's twelve building types (section 7.2), five levels each (7.3), a cost that rises
with the level, and an effect on the economy they pay into (12.1: every facility has a build cost and an
upkeep). Four criteria in `acceptance.md`: building and the four refusals, the level ladder, the economy
reading the building, and upkeep having a consequence.

## What exists, and what is missing

`src/core/economy.mjs` (T-008) gives the nine resources, `nationYield`, `nationUpkeep`, `nationIncome`,
`stabilityOf`, the treasury and `spend`, all pure and integer-only. `src/core/ownership.mjs` says who
owns a tile, `src/core/map.mjs` gives each tile its terrain, population and resource, and
`src/core/serialize.mjs` writes the canonical byte form with an optional treasury argument.

Nothing yet records that a tile carries a building, and nothing in the economy reads one. So a nation's
income today is a function of its land only, which is exactly the gap this task fills.

## Approach

One module, `src/core/buildings.mjs`, and an optional argument threaded into the economy and the
serialiser - the same idiom T-008 used for the treasury, which the reviewer has already accepted twice.

1. **A type table** (D-001): the twelve types from section 7.2 with the document's own purpose for each,
   a production row for the five that produce a resource today plus the city's gold, and an explicit
   "no production until <system>" for the six whose effect belongs to a task that does not exist yet -
   the harbour and airport (T-012's fleets and aircraft), the rail station (transport), the warehouse
   (T-010's storage), the trade centre (trade) and the command centre (T-012's forces). No placeholder
   stands in for those: their production is zero and the record says why in those words.
2. **Five levels, linear in the level** (D-001): a building at level L produces `L * rate` of its
   resource and costs `ceil(base * 1.5^(L-1))` gold to reach (D-002). The document's "capacity" at
   level 3 and "advanced production" at level 5 belong to systems that do not exist yet, so today every
   level is the same rate one step higher; the record says so rather than inventing a second curve.
3. **A store of buildings** (D-004): one building per tile, keyed by tile, holding a type and a level,
   with `buildingAt`, `build`, `upgrade` and `entries`. Every refusal is checked before anything is
   written, so a refused build changes nothing - the same discipline as `expand` and `spend`.
4. **The economy reads it** (D-003): `nationYield` and `nationUpkeep` take an optional `buildings`
   argument; when it is absent the numbers are exactly T-008's, and when it is present each building
   adds its production to the yield and its upkeep to the gold upkeep. T-008's 135 tests stay green
   without being touched.
5. **Upkeep has a consequence** (D-005): a nation that cannot pay its full upkeep pays nothing and all
   of its buildings are idle for that step - no production, no upkeep charged - and the refusal is
   reported. No stock ever goes negative and no partial payment is invented.
6. **The byte form** (D-004): `serializeState` takes the buildings optionally and writes one
   `building:<player>:<q>,<r>:<type>:<level>` line per building, after the resource lines and before
   the start lines, sorted by player and then by tile.

Nothing here ticks and nothing draws. T-011's step engine calls the upkeep settlement.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The twelve types with the document's purpose for each, the production table, the linear level ramp, and the six types that produce nothing until their system's task. |
| D-002 | The cost curve: a base cost per type, `ceil(base * 1.5^(level-1))` to reach a level, inside D-005's building budget. |
| D-003 | How the economy reads buildings: an optional argument, production added to the yield, upkeep added to the gold upkeep, absent meaning T-008's numbers exactly. |
| D-004 | The store, the four refusals, the order of checks, and the building lines in the byte form. |
| D-005 | The unpaid-upkeep outcome: pay in full or the buildings idle, never a negative stock. |

## Test plan

`tests/unit/buildings.test.mjs`, one test per criterion, named for it:

- **A1**: a build on an owned tile deducts the record's level-1 cost from the ledger and leaves the tile
  carrying that type at level 1; each of the four refusals - a tile the nation does not own, a tile that
  already carries a building, a level above five, a cost it cannot pay - reports a reason and leaves the
  serialised state byte-identical, with the ledger and the store compared before and after.
- **A2**: the five levels' costs are strictly increasing for every type; level 6 is refused rather than
  clamped; an upgrade on a tile with no building is refused and creates nothing.
- **A3**: for every type, the same state with and without the building differs in the yield and the
  upkeep by exactly the record's numbers for that type and level, and the tiles' own contribution - the
  yield with no buildings - is identical before and after, which is the map-immutability half.
- **A4**: every type at every level adds its stated upkeep; a nation whose gold cannot cover the full
  upkeep pays nothing, produces nothing that step, keeps every stock at or above zero, and gets a
  refusal that names the shortfall.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | buildings "A1: a build costs the record's price and the four refusals change no byte" |
| A2 | buildings "A2: each level costs more, level five is the last, and upgrading nothing is refused" |
| A3 | buildings "A3: the economy moves by the record's amount and the tiles' own yield does not" |
| A4 | buildings "A4: every building adds upkeep and an unpaid upkeep idles the buildings" |

## Risks, and what is done about it

- **Six types with no effect.** The task's out-of-scope section anticipates it (the harbour, the airport,
  the silo). D-001 gives each of the six its own sentence saying what system it waits for, so a reader
  cannot mistake an effect-not-built-yet for an effect-forgotten, and A3's test asserts their production
  is zero rather than skipping them.
- **A second curve invented at level 3 and 5.** The document's "capacity" and "advanced production" have
  no system to land in yet, so the record states one linear ramp and names what would change it.
- **Two sources of income for one resource.** A building's production is added to the tile yield, so
  `nationYield` keeps one meaning: the gross a nation's holdings produce. The tile half is unchanged and
  A3 asserts that directly.
- **An idle rule that silently forgives debt.** D-005 charges either the whole upkeep or none, so there
  is no partial payment to explain and no debt to carry; the cost of being short is the lost production,
  which is visible in the numbers the test compares.
- **A1's byte-identity, the way it failed on T-008.** The building lines are asserted by count, form,
  order and position in the A1 test before any refusal is tested, and the mutation is run before
  submission.

## Not doing

No supply values (T-010), no units or capacity (T-012), no rendering, no change to the map, the
ownership model, the expansion rule, the ledger's contract or T-008's numbers.
