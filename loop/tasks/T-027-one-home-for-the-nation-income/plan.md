# T-027 - One home for the nation's income: the plan

**Date:** 2026-12-09. **Author:** Muse, Architect. **Round:** plan, round 1 (revised after R-0's REJECT and O-1, O-2). **Requester:** the owner, at 02:08 EET on
2026-12-09 through Main, item 3 of his ordered review.
**State of the tree this plan is written against:** main `7dbc263` (the plan was drafted against it before the turn and is
unchanged by it; no `src/` or `tests/` file has moved for this task).

## 0. What the task is

One function owns a nation's income, every consumer reads that function's result, and a test fails if a second
computation of the income ever appears. That is the owner's third ordered item, and T-015's O-7 is the same defect on the
record.

## 1. The code as it stands: three sites, one of them the home

| site | what it does | is it the home? |
| --- | --- | --- |
| `nationIncome` (`src/core/economy.mjs:190`) | `nationYield` less every key of `nationUpkeep`, returned as `{ income, yield, upkeep }` | **yes, this is the one function** for the settlement's answer |
| `stepEconomy`'s refusal branch (`src/core/economy.mjs:379-390`) | builds the idling answer itself: `nationYield(...)` **without `buildings`**, then `income.food -= full.upkeep.food` | no - a second home, for a second and different number: T-009's D-005 idling income (section 1a). The number is right; the arithmetic is not the only place it is written |
| `settlementOf` (`src/core/ai.mjs:167-175`) | keeps `gross` and `upkeep` apart and `settlementWillClear` tests `balance + gross - upkeep >= 0` (`:190`) | no - a third arithmetic, agreeing today only because it makes the same two calls with the same arguments |

The refusal branch is the one O-7 names, and the defect is a second home rather than a wrong answer: it recomputes, from
its own calls, a number the engine already knows how to compute, and nothing makes the two computations stay in step. The
AI's copy is the same defect in a different shape: it will keep agreeing only while both of its calls keep matching the
settlement's.

**A test already documents the branch**: `tests/unit/economy-one-home.test.mjs`, "A1 the refused branch keeps its own
arithmetic", asserts only the shape (`idle`, a shortfall) and says in its comment that the branch is "untouched by this
task and its number is different by design". That comment is right about the number - section 1a says why - and silent
about where the number comes from, which is what this task ends.

## 1a. The correct behaviour, stated before the old test is changed

The owner's instruction: state the correct economic behaviour explicitly before the test that treated the income
difference as intentional is changed, and do not delete that test without explaining why it was wrong. So, first the
rule, then the test.

**The rule the engine is supposed to implement.**

1. A nation's **yield** is what its tiles and buildings produce, by resource, at its tax level.
2. A nation's **upkeep** is what its buildings and its army cost, by resource.
3. A nation's **income** is, for every resource the upkeep covers, the yield less the upkeep; for every other resource,
   the yield itself. That is the number the settlement charges, the ledger moves by, and the card and the strip draw.
4. A **refusal does not charge the settlement, and the refused step is not idle in its numbers.** T-009's D-005 sets what
   a refusal does, in its own words: "On a refusal, the yield for that step is the tiles' yield alone - every building's
   production is zero - and the gold upkeep is not charged ... The food upkeep is still charged, because it is the
   population's and not the buildings'." That is the **idling income**, and it is both what the refusal reports and what
   the refused step applies: `src/core/simulation.mjs:93-96` runs `applyIncome` for an idle settlement, so a refused step
   moves the stocks. Measured on the reviewer's fixture (24x18, seed 7, p1 with one city and one gold short), a refused
   step reports `gold: 2, food: 1` and moves gold from 3 to 5, where the settlement's charged income on the same state is
   `gold: 1`.
5. The idling income is therefore **not** the settlement's number, and that is right: the player is told what the refused
   step actually produced, and a step that produced nothing from its buildings reports nothing from them. Two numbers,
   two meanings, each of them correct - and each of them computed in one place.

**What the old test claimed, and what was actually wrong with it.**
`tests/unit/economy-one-home.test.mjs` carries "A1 the refused branch keeps its own arithmetic", with the comment "the
branch is untouched by this task and its number is different by design (T-009's D-005)". The reviewer measured this
round, and the plan's first version was wrong about it in a way that has to be recorded rather than quietly fixed:

- **"its number is different by design" is true.** The branch calls `nationYield({ map, ownership, playerId, taxLevel })`
  and leaves `buildings` out **because T-009's D-005 says the buildings do not produce when the upkeep is unpaid**; it then
  subtracts the food upkeep and not the gold one, which is T-009's D-005 again. Two existing tests assert exactly that:
  `tests/unit/buildings.test.mjs` A4 (`:231-240`, the tiles-only yield and the full gold bill) and
  `tests/unit/simulation.test.mjs` A2 (`:147-161`, the stocks a refused step moves). Both stay green, untouched, as
  T-009's D-005's own assertions - they are not stale baselines.
- **What was wrong is narrower: the test never says where the number comes from.** It pins the shape (a short nation
  idles, reports a shortfall, settles nothing) and the branch builds its own arithmetic to satisfy it. Two homes for one
  arithmetic is the defect O-7 names; the *number* is not the defect.

**So the test is replaced, not deleted, and the arithmetic moves without the number moving.** The replacement keeps every
shape assertion and gains the one that was missing: the refused branch's income **is** the one function's idling answer,
resource by resource, on a fixture whose building makes the idling answer differ from the settlement's; and the
settlement's charged income differs from the idling answer by exactly the building's production and the gold upkeep. If
that test can be made to pass without the code change, it is the wrong test, and the implementation round says so rather
than bending it.

## 2. The change, by file and call site

| file | call site | change |
| --- | --- | --- |
| `src/core/economy.mjs` | `nationIncome` `:190`, `stepEconomy` refusal branch `:379-390` | an exported `idleIncome({ map, ownership, playerId, taxLevel, buildings, units })` owns T-009's D-005 idling arithmetic - the tiles' yield alone, the food upkeep charged, the gold upkeep not charged - and `nationIncome` shares its subtraction with it, so both answers come from one place. The refusal branch reads `idleIncome(...)` instead of calling `nationYield` itself; `reason`, `short` and `upkeep` stay as they are, computed from `full.upkeep.gold` and the balance, which is what a refusal is about. **The numbers do not move.** |
| `src/core/ai.mjs` | `settlementOf` `:167`, `settlementWillClear` `:190`, the `deps` object `:135` | the binding is resolved once, `const incomeOf = deps.nationIncome ?? nationIncome;`, and `settlementOf` calls `incomeOf(...)` once, returning `{ balance, income: income.gold, upkeep: upkeep.gold }`; `settlementWillClear` reads the same object instead of re-deriving the net. `nationIncome` also joins the default `deps` at `:135` for a caller that builds its own. This is O-2's second route (D-005, this task): an engine that was injected with four keys keeps working, and a caller that injects a `nationIncome` gets the engine's own answer, which is the point of `deps`. |
| `tests/unit/economy-one-home.test.mjs` | the refused-branch test `:128-140` | replace "keeps its own arithmetic" with the assertion in section 1a: the refused income **is** the one function's idling answer, resource by resource, on a fixture whose building makes the two answers differ, and the settlement's charged income differs from it by the building's production and the gold upkeep. |
| `tests/unit/income-one-home.test.mjs` (new) | - | the static test, the property test, the idling-answer test and the fallback test in section 3 |

Nothing else moves: no rate, no resource, no rule, no copy, nothing in `ui/` (the card and the strip already read
`nationIncome` at `snapshot.mjs:164` and `:189`, which is why the settlement agreeing with them was the T-020 fix).

## 3. The tests, against the six criteria

- **A1 one home.** The static test: read `src/core/*.mjs` and `src/ui/*.mjs` as text and assert that the shape
  "a yield's key less an upkeep's key" appears only inside `nationIncome`. Written as a narrow, commented rule - the
  property is about arithmetic on the two objects, not about the word "income" - so it does not fire on comments.
- **A2 every consumer reads it.** Four tests: the settlement's income equals `nationIncome`'s; the refused branch's
  income equals `idleIncome`'s, resource by resource, on a fixture whose building makes the idling and charged answers
  differ; the card's gold delta equals it; the AI's settlement forecast equals it (on a fixture where the old forecast
  would have differed). Plus the fallback test: `decide` called with a four-key engine as
  `tests/unit/ai-asks-the-engine.test.mjs` builds one still settles its forecast through `nationIncome` rather than
  throwing, and `decide` called with a counted `nationIncome` in `deps` uses that one instead.
- **A3 a second computation fails the suite.** The mutation: put the inline subtraction back in `stepEconomy`'s refusal
  branch as it stands today, and the A1 and A2 tests go red. The run is recorded with its output, and if any mutation
  stays green that is recorded as a finding rather than dropped.
- **A4 any two paths agree on any map size.** A property test over generated maps - at least three sizes, more than one
  nation, a paying and a non-paying treasury, with and without buildings - asserting the one function's income equals the
  ledger's net movement when the settlement succeeds, and equals the refused branch's report when it does not.
- **A5 no number moves.** The T-020c golden on the same fixture - balance 3472, gross 104, upkeep 28, two infantry and a
  factory at tax high - asserted unchanged, plus the refusal case's own golden taken before the change (its reported
  income, yield and upkeep and the stocks it moves). `buildings.test.mjs` A4 and `simulation.test.mjs` A2 are T-009's D-005's own
  assertions and stay green untouched; a change to either would mean the number moved. The gate must be green at 377 plus
  the new tests.
- **A6 confined.** `git diff --stat` names only the four files above - no rate, no resource, no rule, no copy, nothing
  under `docs/`, `README.md`, `loop/state/` or `tests/adversarial/`.

## 4. What could break, and how it is caught

- **The refused branch's reported income does not change.** That is the point: the arithmetic moves into `idleIncome` and
  the number stays. A refusal-case golden taken before the change - the reported income, yield and upkeep and the stocks
  a refused step moves - is asserted unchanged afterwards, and the replaced test in section 1a pins the same number from
  the other side.
- **The refused step moves the ledger, and always did.** `src/core/simulation.mjs:93-96` applies the refused income for
  an idle settlement, so the consumer is the ledger as well as the report - the reviewer measured gold moving 3 to 5 on
  a refused step. The plan's first version said the ledger does not move and that the report is the only consumer; both
  were false, and the refusal golden is what holds this now.
- **The AI's forecast changes** only if `deps.nationIncome` and the two calls it replaces ever disagreed, which on the
  measured fixtures is nowhere. A5's golden and the existing AI tests (A14 among them) catch a move; the bench is not
  re-run for this task, and the completion report will say the decisions were compared by count, not by timing.
- **An injected engine that omits the one function is a real caller, not a test detail.** O-2 found it because `deps`
  replaces whole. The resolved binding is the fix (D-005, this task), and the fallback test in section 3 is what proves a four-key
  engine still works instead of throwing.
- **A static test can be brittle.** It is written against the arithmetic, with the failure message naming the file and line
  it found, and the plan says so rather than pretending it is a proof.

## 5. Acceptance mapping

| criterion | where it is answered |
| --- | --- |
| A1 exactly one function computes the income | section 2's table names the home, and section 3's static test is what holds it |
| A2 every consumer reads it | section 3, three tests: the settlement, the card, the AI's forecast |
| A3 a second computation fails the suite | section 3, the mutation and the recorded run |
| A4 any two paths agree on any map size | section 3, the property test over generated maps |
| A5 no number moves | section 3, the T-020c golden plus a refusal-case golden taken before the change |
| A6 the change is confined | section 2's four files, and `git diff --stat` in the completion report |

## 6. Cost

Four files: two in `src/core`, two in `tests/unit`. No new module, no new dependency, no rate, no criterion outside this
task re-baselined except the refused-branch test this task exists to change. One round.
