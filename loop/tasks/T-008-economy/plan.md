# T-008 plan - the economy: nine resources, income, upkeep and the tax level

Revision 1, 2026-12-07. First task of RUN-002. Candidate worktree `.worktrees/architect`.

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

One module, `src/core/economy.mjs`, and one small extension to the serialiser.

1. **A resource table**, exported and frozen, that says for each of the nine resources which tile
   field feeds it, at what rate, on which terrains, and what it funds (D-001). Every yield is a pure
   function of one tile's own data, so the nation's total is a sum over the tiles it owns - which is
   what makes income additive and, with it, "twice the same land earns twice as much".
2. **A treasury**: the eight resources that are not money, held as non-negative integers per nation
   with `credit`, `debit` and `entries` shaped exactly like the ledger's, so there is one idiom for
   stocks in the codebase (D-004).
3. **One money**: gold is the ledger's balance, not a ninth stock in a second place. The treasury
   reads and writes it through the ledger, and `spend` is all-or-nothing across gold and the other
   eight (D-003).
4. **Tax levels**: exactly three, each a gold rate and a stability delta, with stability a real
   clamped quantity in the model (D-002). A level that is not one of the three is refused.
5. **Income and upkeep**: `nationYield`, `nationUpkeep`, `nationIncome` = yield - upkeep, and
   `stabilityOf`. Upkeep is gold and food, and it grows with the state's size, which is section
   12.1's rule that a bigger state costs more to administer.
6. **Serialisation**: `serializeState` gains one sorted line per nation per resource, so a refused
   spend can be asserted byte-identical (A1) and T-011 has somewhere to add the tick and the units.

Nothing here ticks. T-011's step engine is what calls `nationIncome` and credits it.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The nine resources, their tile source, their rate and what they fund, in one table, with the JSON form the A4 test parses. |
| D-002 | Three tax levels, their gold rate and their stability delta, and stability as a clamped integer with a stated base. |
| D-003 | One money: gold is the ledger's balance; the treasury holds the other eight; `spend` is all-or-nothing across all nine. |
| D-004 | The treasury store's shape, its refusals, and the two lines it adds to the canonical byte form. |

## Test plan

`tests/unit/economy.test.mjs`, one test per criterion, each named for it:

- **A1**: every stock is a non-negative integer after a run of credits and debits; a spend larger than
  a stock is refused with a reason, and the serialised state after the refusal is byte-identical to
  the state before it. The test also asserts a refused spend of *one* resource leaves the other eight
  untouched, which is the all-or-nothing half of D-003.
- **A2**: income and upkeep are pure (called twice on the same state, the same numbers); a nation
  with no tiles earns zero of every resource; income is additive over disjoint territory, so a nation
  owning twice the same land earns twice as much gold at the same tax level.
- **A3**: the three levels are the only accepted values; from low to medium to high, gold income rises
  and stability falls, each asserted separately with the other held still; a fourth value is refused
  rather than clamped.
- **A4**: the test reads D-001's fenced JSON table, parses it, asserts it equals the module's exported
  table, and recomputes a nation's expected income from the map's own tiles with the record's rates -
  then compares that with what the module reports.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | economy "A1: every stock is a non-negative integer and a refused spend changes no byte" |
| A2 | economy "A2: income is a pure, additive function of the tiles a nation owns" |
| A3 | economy "A3: the three tax levels move gold up and stability down, and a fourth is refused" |
| A4 | economy "A4: every rate the code uses is the rate the record states" |

## Risks, and what is done about it

- **Two moneys.** The ledger already holds money and the economy needs a gold stock. D-003 makes the
  ledger the only home for gold and the treasury a view over it, and the A1 test asserts a spend moves
  the ledger's balance and not a second copy.
- **Rounding that breaks additivity.** A nation's income is a sum of per-tile floors, never a floor of
  a sum, so additivity holds exactly and A2's doubling is a consequence rather than a coincidence.
- **A rate the record and the code disagree on.** A4 parses the record and compares it with the
  exported table, so the two cannot drift the way a prose table can.
- **Population as a stock and as a yield.** Population is read from the tiles, not produced by this
  module; growth is a later task's. D-001 says so in the table rather than leaving a zero that looks
  like a placeholder.

## Not doing

No buildings (T-009), no supply (T-010), no ticking (T-011), no units (T-012), no rendering, no
change to the map, the ownership model, the expansion rule or the ledger's contract.
