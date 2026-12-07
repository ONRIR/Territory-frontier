# T-008 plan - the economy: nine resources, income, upkeep and the tax level

Revision 2, 2026-12-07. Answers O-1 (population has one owner), O-2 (A2's doubling is asserted on the
yield, not the net) and O-3 (the rates are raised and re-measured on the demo map), plus the three
notes from R-0. Revision 1 was rejected on those three objections; `git log` on this file has it.

First task of RUN-002. Candidate worktree `.worktrees/architect`.

## What the task asks for

Nine resources, the income a nation's own territory produces each step, the upkeep it pays, and the
tax level that trades income against stability - all of it a pure function of the state, integer-only,
with spending that refuses rather than clamps. Four criteria in `acceptance.md`, all of them provable
in Node with no rendering.

## What exists, and what is missing

`src/core/map.mjs` gives every tile a `terrain` (one of six), a `population` (0-14 by terrain) and a
`resource` (0-12 by terrain), and the map is immutable. `src/core/ownership.mjs` answers who owns a
tile and what a nation owns. `src/core/ledger.mjs` holds money, integer-only, with `credit`, `debit`,
`balanceOf` and `entries`. `src/core/serialize.mjs` writes the canonical byte form: map line, one line
per tile, one per player's balance, one per start tile.

What does not exist is anything that turns that data into an economy: there is no notion of a
resource other than money, no income, no upkeep, no tax level and no stability. `src/ui/snapshot.mjs`
derives population, resource and power for the HUD from the tiles directly, and marks manpower and
stability as PLACEHOLDER - it is a display, not a model, and this task does not touch it.

## Approach

One module, `src/core/economy.mjs`, and one optional argument on the serialiser.

1. **A resource table**, exported and frozen, that says for each of the nine resources which tile
   field feeds it, at what rate, on which terrains, and what it funds (D-001). Every yield is a pure
   function of one tile's own data, so the nation's total is a sum over the tiles it owns - which is
   what makes the yield additive and, with it, "twice the same land earns twice as much".
2. **One owner per resource** (D-003). Gold is the ledger's balance. Population is the tiles': it is
   summed from the map on every read and has no counter anywhere. The treasury holds the other seven
   as non-negative integers with the ledger's own idiom and refusals (D-004). `stocksOf` reads all
   nine from their owners; `spend` is all-or-nothing across the resources a cost names, and refuses a
   cost that names population, because nothing in this task recruits.
3. **Tax levels**: exactly three, each a gold rate and a stability delta, with stability a real
   clamped quantity in the model (D-002). A level that is not one of the three is refused.
4. **Income and upkeep**: `nationYield` (gross, a sum over tiles), `nationUpkeep` (gold and food, from
   the state's size), `nationIncome` = yield - upkeep, and `stabilityOf`. The yield is additive; the
   net is not, because upkeep's ceilings are taken on the totals - A2's doubling is asserted on the
   yield and the test is named for it.
5. **Serialisation**: `serializeState` takes the treasury as an optional argument and, when it is
   given, writes one sorted `resource:` line per nation per resource. Existing callers pass no
   treasury and get today's bytes.
6. **The opening position is measured, not asserted** (D-001): the rates are chosen against the demo
   map's two 40-tile nations and the measurement is in the record, with the first-building budget
   T-009 has to meet.

Nothing here ticks. T-011's step engine is what calls `nationIncome` and credits it.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The nine resources, their tile source, their rate, what they fund, and which store owns each; the measured opening position; the budget handed to T-009. |
| D-002 | Three tax levels at 25/40/55 percent, their stability deltas, stability as a clamped integer with a stated base, and the state A3 is asserted on. |
| D-003 | One owner per resource: gold the ledger's, population the tiles', seven in the treasury; `spend` all-or-nothing and refusing population. |
| D-004 | The treasury store's shape, its refusals, the optional serialiser argument and the seven byte-form lines. |
| D-005 | The match model, derived from `docs/design/decisions.md` D-004 (the owner's rule: no fixed time, total map control or a peace vote, 8-10 minutes typical), the 30-second step that makes a typical match 16-20 steps, the measured pace to total control, and the building and unit budgets T-009 and T-012 inherit. Added on Main's instruction; it changes no rate. |

## Test plan

`tests/unit/economy.test.mjs`, one test per criterion, each named for it:

- **A1**: every stock is a non-negative integer after a run of credits and debits; a spend larger than
  a stock is refused with a reason, and the serialised state after the refusal is byte-identical to
  the state before it. The test also asserts a refused spend of *one* resource leaves the other six
  and the ledger untouched, and that population's balance is the tiles' sum before and after - the
  all-or-nothing half of D-003 and O-1's single owner.
- **A2**: the yield and the upkeep are pure (called twice on the same state, the same numbers); a
  nation with no tiles earns zero of every resource; the yield is additive over disjoint territory, so
  a nation owning twice the same land earns twice as much gold at the same tax level. The test is
  named for the yield and also asserts the net is *not* doubled, with the ceilings' arithmetic, so the
  distinction is visible in the test rather than in a footnote.
- **A3**: the three levels are the only accepted values; from low to medium to high, gold income rises
  and stability falls, each asserted separately with the other held still; a fourth value is refused
  rather than clamped. The fixture is stated: the demo map's p1 territory, seed 7, 40 tiles, 222
  population, where gold is 39 / 70 / 104 and stability 70 / 60 / 45.
- **A4**: the test reads D-001's fenced JSON table, parses it, asserts the seven yield rows and gold's
  tax rate equal the module's exported table, skips the stock row by its `"stock": true` marker, and
  recomputes a nation's expected income from the map's own tiles with the record's rates - then
  compares that with what the module reports.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | economy "A1: every stock is a non-negative integer and a refused spend changes no byte" |
| A2 | economy "A2: the yield is a pure, additive function of the tiles a nation owns" |
| A3 | economy "A3: the three tax levels move gold up and stability down, and a fourth is refused" |
| A4 | economy "A4: every rate the code uses is the rate the record states" |

## Risks, and what is done about it

- **Two homes for one resource.** Revision 1 had population in two places; D-001's table names one
  owner per resource, population is summed from the tiles and has no counter, and the treasury refuses
  to touch gold or population at all.
- **Rounding that breaks additivity.** A nation's yield is a sum of per-tile floors, never a floor of
  a sum, so additivity holds exactly and A2's doubling is a consequence rather than a coincidence. The
  cost is measured in D-001: per-tile floors give about a third less gold than the same rate on the
  total, which is why the rates are 25/40/55 rather than 10/15/22.
- **A rate the record and the code disagree on.** A4 parses the record and compares it with the
  exported table, so the two cannot drift the way a prose table can.
- **A balance claim that is not measured.** D-001 carries the measurement, the method and the
  territory it was taken on, so the next reviewer can re-run it rather than trust it.
- **Population as a stock and as a yield.** Population is read from the tiles, not produced here;
  growth is a later task's. D-001 says so in the table itself, not only in prose.

## Not doing

No buildings (T-009), no supply (T-010), no ticking (T-011), no units (T-012), no rendering, no
change to the map, the ownership model, the expansion rule or the ledger's contract.
