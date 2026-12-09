# T-027 - One home for the nation's income: the plan

**Date:** 2026-12-09. **Author:** Muse, Architect. **Round:** plan, round 0. **Requester:** the owner, at 02:08 EET on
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
| `nationIncome` (`src/core/economy.mjs:190`) | `nationYield` less every key of `nationUpkeep`, returned as `{ income, yield, upkeep }` | **yes, this is the one function** |
| `stepEconomy`'s refusal branch (`src/core/economy.mjs:379-390`) | rebuilds the income itself: `nationYield(...)` **without `buildings`**, then `income.food -= full.upkeep.food` | no - a second computation, and it **disagrees**: a nation with a factory is told a smaller income than the settlement would charge, because the buildings are not in the call |
| `settlementOf` (`src/core/ai.mjs:167-175`) | keeps `gross` and `upkeep` apart and `settlementWillClear` tests `balance + gross - upkeep >= 0` (`:190`) | no - a third arithmetic, agreeing today only because it makes the same two calls with the same arguments |

The refusal branch is the one O-7 names, and the divergence is not hypothetical: it is the one place in the engine where a
number is reported to the player from a call that leaves out an argument the settlement uses. The AI's copy is the same
defect in a different shape: it will keep agreeing only while both of its calls keep matching the settlement's.

**A test already documents the split**: `tests/unit/economy-one-home.test.mjs`, "A1 the refused branch keeps its own
arithmetic", asserts only the shape (`idle`, a shortfall) and says in its comment that the branch is "untouched by this
task and its number is different by design". That comment is what this task ends.

## 1a. The correct behaviour, stated before the old test is changed

The owner's instruction: state the correct economic behaviour explicitly before the test that treated the income
difference as intentional is changed, and do not delete that test without explaining why it was wrong. So, first the
rule, then the test.

**The rule the engine is supposed to implement.**

1. A nation's **yield** is what its tiles and buildings produce, by resource, at its tax level.
2. A nation's **upkeep** is what its buildings and its army cost, by resource.
3. A nation's **income** is, for every resource the upkeep covers, the yield less the upkeep; for every other resource,
   the yield itself. That is the number the settlement charges, the ledger moves by, and the card and the strip draw.
4. A **refusal** charges nothing and pays nothing: no stock, no balance, no tile moves. What a refusal *reports* is
   still the same income - the player is being told what the settlement would have done and why it could not.

**What the old test claimed, and why it was wrong.** `tests/unit/economy-one-home.test.mjs` carries "A1 the refused
branch keeps its own arithmetic", with the comment "the branch is untouched by this task and its number is different by
design (T-009's D-005)". Both halves of that are wrong:

- **"its number is different by design"** - it is not by design. The branch calls
  `nationYield({ map, ownership, playerId, taxLevel })` and **leaves `buildings` out of the argument**, so whenever a
  nation owns a building the refusal reports a *smaller* income than the settlement would charge. That is an omission in
  a call, not a decision anyone recorded.
- **"different" cannot be a design at all** for a number the player reads. The card and the strip draw
  `nationIncome(...).income` (`src/ui/snapshot.mjs:164`, `:189`), so a refusal that reports a second arithmetic is the
  exact defect T-020 was written to end: one number with two homes.

**So the test is replaced, not deleted.** It keeps every shape assertion it has (a short nation idles, it reports a
shortfall, it settles nothing) and gains the one it was missing: the refused branch's income **is** `nationIncome`'s,
resource by resource, on a fixture whose buildings make the two differ today. If that test can be made to pass without
the code change, it is the wrong test, and the implementation round says so rather than bending it.

## 2. The change, by file and call site

| file | call site | change |
| --- | --- | --- |
| `src/core/economy.mjs` | `stepEconomy` refusal branch `:379-390` | take the reported `income`, `yield` and `upkeep` from `nationIncome({ ..., buildings, units })`; keep the reason and `short` computed from `full.upkeep.gold` and the balance, which is what the refusal is actually about |
| `src/core/ai.mjs` | `settlementOf` `:167`, `settlementWillClear` `:190`, the `deps` object `:136` | `nationIncome` joins `deps`; `settlementOf` reads `nationIncome(...)` once and returns `{ balance, income: income.gold, upkeep: upkeep.gold }`; `settlementWillClear` reads the same object instead of re-deriving the net |
| `tests/unit/economy-one-home.test.mjs` | the refused-branch test | replace "keeps its own arithmetic" with the assertion that the refused branch's income **is** `nationIncome`'s, resource by resource, on a fixture whose buildings make the two differ today |
| `tests/unit/income-one-home.test.mjs` (new) | - | the static test and the property test in section 3 |

Nothing else moves: no rate, no resource, no rule, no copy, nothing in `ui/` (the card and the strip already read
`nationIncome` at `snapshot.mjs:164` and `:189`, which is why the settlement agreeing with them was the T-020 fix).

## 3. The tests, against the six criteria

- **A1 one home.** The static test: read `src/core/*.mjs` and `src/ui/*.mjs` as text and assert that the shape
  "a yield's key less an upkeep's key" appears only inside `nationIncome`. Written as a narrow, commented rule - the
  property is about arithmetic on the two objects, not about the word "income" - so it does not fire on comments.
- **A2 every consumer reads it.** Three tests: the settlement's income equals `nationIncome`'s; the card's gold delta
  equals it; the AI's settlement forecast equals it (on a fixture where the old forecast would have differed).
- **A3 a second computation fails the suite.** The mutation: put the inline subtraction back in `stepEconomy`'s refusal
  branch as it stands today, and the A1 and A2 tests go red. The run is recorded with its output, and if any mutation
  stays green that is recorded as a finding rather than dropped.
- **A4 any two paths agree on any map size.** A property test over generated maps - at least three sizes, more than one
  nation, a paying and a non-paying treasury, with and without buildings - asserting the one function's income equals the
  ledger's net movement when the settlement succeeds, and equals the refused branch's report when it does not.
- **A5 no number moves.** The T-020c golden on the same fixture - balance 3472, gross 104, upkeep 28, two infantry and a
  factory at tax high - asserted unchanged, plus the refusal case's own golden taken before the change. The gate must be
  green at 377 plus the new tests.
- **A6 confined.** `git diff --stat` names only the four files above.

## 4. What could break, and how it is caught

- **The refused branch's reported income changes** wherever a nation owns a building. That is the defect, and the only
  consumer is the refusal's own report (the ledger does not move on a refusal). The property test and the re-baselined
  refused-branch test pin both sides.
- **The AI's forecast changes** on the same fixtures, which can change how often it decides the settlement will not clear.
  A5's golden and the existing AI tests (A14 among them) catch a move; the bench is not re-run for this task, and the
  completion report will say the decisions were compared by count, not by timing.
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
