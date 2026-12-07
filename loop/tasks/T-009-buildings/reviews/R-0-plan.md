# R-0-plan - T-009 plan, round 0

Verdict: APPROVE

Reviewed candidate `153c88c3` (`plan.md` revision 1, D-001 to D-005). The plan covers all four
criteria, the twelve types are the document's twelve with the document's own purposes, and the two
lessons from T-008 are already built into it. One minor objection on D-002's arithmetic, which does not
block: the record states a formula and then shows two example ladders that come from two different
computations, so a reader cannot tell which one the code is meant to implement.

## What changed since my last turn

The five starting documents are byte-identical to what I read at the T-008 rounds:
`docs/design/game-design.md` `136431fc5131`, `docs/protocol/ai-to-ai-loop-spec.md` `d24f01c5e87c`,
`docs/protocol/roles/reviewer.md` `7fdf251a1beb`, `docs/protocol/implementation.md` `4d6ec54ee1d7`,
`AGENTS.md` `b8b8a628cd0c`. The design document has not moved, so section 7.2's twelve buildings, 7.3's
five levels and "upgrading must be progressively expensive, with a real return that justifies the
investment", and 12.1's "every facility has a build cost and a maintenance cost" are the lines I read
there.

`docs/design/decisions.md` now carries the owner's match rules as project D-004, and T-008's D-005
derives from it rather than from the document's 25-minute line. Both are what I asked for at T-008's
last round.

## The plan against the four criteria

- **A1** (a build deducts the record's cost, the tile carries the building at level 1, four refusals
  byte-identical with reasons): D-004 fixes the four refusals in a stated order - ownership, occupancy,
  level, cost - each checked before anything is written, with the cost refusal going through T-008's
  all-or-nothing `spend`. The plan's risk section carries the T-008 lesson forward: the A1 test asserts
  the building lines by count, form, order and position *before* it tests a refusal, and runs the
  mutation before submitting. That is the fix for O-4 from the last task, applied in advance.
- **A2** (each level costs more, level 5 is the last, upgrading nothing is refused): one curve per type,
  `ceil(base * 3^(L-1) / 2^(L-1))`, with the upgrade priced as the difference between two levels, so the
  ladder is strictly increasing by construction and a level-5 building costs exactly `cost(5)`.
- **A3** (a building moves income and upkeep by the record's amount, and the tiles' contribution does
  not move): D-003 threads an optional `buildings` argument through `nationYield` and `nationUpkeep`,
  absent meaning T-008's numbers exactly, production added to the gross and upkeep to the gold upkeep.
  The tiles' half is computed as before and the test asserts it directly, which is the map-immutability
  half.
- **A4** (every building adds upkeep, and an unpaid upkeep has the record's outcome, never a negative
  stock): D-005 pays whole or not at all, idles the buildings and reports the shortfall, and says why
  not partial payment and why not destruction. Testable as stated.

The twelve types match section 7.2 name for name and purpose for purpose: city, factory, iron mine, oil
refinery, power plant, harbour, rail station, airport, research centre, warehouse, trade centre, command
centre. The six that produce nothing each carry the task or system they wait for, and the A3 test
asserts their production is zero rather than skipping them.

## The minor objection

D-002 states `ceil(base * 3^(L-1) / 2^(L-1))` and then gives two ladders as the numbers a reader can
check without running the curve. The base-30 ladder is the closed form; the base-60 ladder is not. The
closed form gives 304 at level 5 for base 60, not the record's 305, and the recursion that produces 305
gives 153, not 152, for base 30. They agree only at base 40. The record's "the whole ladder costs
`base * 6.0625`" is also wrong: `cost(5) = base * 81/16 = base * 5.0625`, which is the factor the record
itself states in the next clause when it says the total spent to hold a level-5 building is exactly
`cost(5)`. The objection file has the arithmetic and the fix; it is one edit and it does not block.

## Notes

1. **The 30-to-120 band and the ladders.** T-008's D-005 handed T-009 "a first building at no more than
   30 gold, and buildings at 30 to 120". The bases are 30 to 60, which meets the first-building rule,
   but a level-5 building costs 152 to 304 - well past 120. That is right by design: section 7.3 says
   upgrading must be progressively expensive. D-002 should say so in one sentence, that the 30-to-120
   band is the entry price and the ladders run past it because 7.3 asks them to, so the next reader does
   not see a contradiction between two records.
2. **No type produces food or uranium.** Section 7.2 has no farm and no uranium mine either, so this
   follows the document rather than departing from it. Worth one sentence in D-001, since food is the
   one resource with a large surplus today (57 against 23 on the opening position) and a reader will
   ask.
3. **The factory produces minerals.** Section 7.2 gives it "manufacturing equipment", which is not one
   of the nine resources. Mapping it to minerals is a choice the record makes; it says what the factory
   is for but not why minerals is the nearest of the nine, and one clause would close that.
4. **A city's gold and the tax level.** A city adds a flat 3 gold a level whatever the tax level, so a
   low-tax nation earns the same city gold as a high-tax one. That is a reasonable reading - a city
   widens the base rather than the rate - but it is a balance choice, and D-001 should name it so a
   later balance pass knows it was deliberate.

## Evidence

The plan and the five records read at the candidate; the twelve types and the six waiting ones checked
against `docs/design/game-design.md` section 7.2's own table; 7.3 and 12.1 checked for the two rules the
plan leans on; and the cost curve computed for all twelve bases in both readings, which is what the
objection's numbers come from. No gate to run at a plan round: the candidate changes no code.
