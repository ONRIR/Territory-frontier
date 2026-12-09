# Review R-0 - T-027-one-home-for-the-nation-income, plan round

Verdict: REJECT

Two objections, both about the change rather than the writing. The task is right and the defect T-015's O-7 names is real: the
refused branch computes the income a second time. But section 1a and section 2 also change *what* a refusal reports, and
T-009's D-005 and two tests say what it reports today is correct. Section 1a is the part the owner reads, so it has to be right
before this plan is approved.

## The call sites, checked at this candidate (3ef1d84dac)

| the plan says | the tree says | holds |
| --- | --- | --- |
| `nationIncome` is the home, `src/core/economy.mjs:190` | `export function nationIncome(...)` at 190, returning `{ ok, income, yield, upkeep }` with `income[r] = yield[r] - upkeep[r]` over the upkeep's keys | yes |
| `stepEconomy` at `:375`, refusal branch `:379-390` | `export function stepEconomy` at 375, `if (balance < full.upkeep.gold)` at 379, the branch returns at 385-392 | yes |
| the branch leaves `buildings` out and subtracts food only | `nationYield({ map, ownership, playerId, taxLevel })` at 380, `income.food -= full.upkeep.food` at 383 | yes |
| `settlementOf` `src/core/ai.mjs:167`, `settlementWillClear` `:190`, `deps` `:136` | 167, 190 and 135 | yes, `deps` is at 135 |
| the card and the strip read `nationIncome(...).income` at `snapshot.mjs:164` and `:189` | `resourceRowsFor` at 164 and `selectedFor` at 189 | yes |
| the old test is `economy-one-home.test.mjs`, shape only | `test('A1 the refused branch keeps its own arithmetic')` at 128, asserting `ok`, `idle` and `shortfall > 0` at 137-139 | yes |
| the T-020c golden is balance 3472, gross 104, upkeep 28 | `tests/unit/ai-asks-the-engine.test.mjs:181` and `:197` | yes |

## Evidence: the measurement that decides this round

Because the plan's whole argument turns on what a refusal's number is, I took it rather than reading it. On this tree, a 24x18
map, seed 7, p1 owning one city and left one gold short:

```
built a city: true
refused outcome: {"ok":true,"idle":true,"shortfall":1}
  reported income : {"gold":2,"food":1,"iron":0,...}
  reported upkeep : {"gold":4,"food":1}
  nationIncome    : {"gold":1,"food":1,"iron":0,...}
  gold before/after the step: 3 5 => moved by 2
```

The refused branch reports gold 2, the tiles' gold alone. `nationIncome` on the same state reports gold 1, the settlement's
number. And the refused step moved gold from 3 to 5: the refused income is applied to the ledger, not merely reported.

The gate on this branch, run rather than cited: `npm test`, 377 pass, 0 fail. The tests this review rests on were read at the
candidate and are named in O-1 and O-2 with their line numbers; the numbers above are my own run, not the plan's prose.

## Why that rejects the plan

T-009's D-005 says, in its own words, that on a refusal "the yield for that step is the tiles' yield alone - every building's
production is zero - and the gold upkeep is not charged ... The food upkeep is still charged, because it is the population's".
The refused branch implements exactly that, and two tests assert it:

- `tests/unit/buildings.test.mjs` A4 (:231-240) requires `settled.yield` to deep-equal the tiles-only yield ("the buildings must
  not produce when the upkeep is unpaid") and `settled.upkeep.gold` to be the full bill;
- `tests/unit/simulation.test.mjs` A2 (:147-161) requires gold to move by the tiles-only gold and food by the tiles' food less
  the food upkeep, with every other resource untouched, on an idle settlement.

So the old test's comment, "its number is different by design (T-009's D-005)", is true. Section 1a's claim that leaving
`buildings` out is "an omission in a call, not a decision anyone recorded" is false: that omission is how D-005's idling rule is
implemented. The defect O-7 names is the duplicate arithmetic, not the number, and the fix has to move the arithmetic into one
home without moving the number.

Two smaller corrections in section 4, in the same direction, recorded here rather than as objections:

- "the ledger does not move on a refusal" is false. Measured above, gold moved by 2. What is not charged on a refusal is the
  gold upkeep; the tiles still produce.
- "the only consumer is the refusal's own report" is the same error in another shape: `src/core/simulation.mjs:93-96` applies
  the refused income through `applyIncome` for an idle settlement.

## Objections filed

- **O-1** - the refusal reports and applies the idling step's income, and section 1a's rule 4 contradicts D-005.
- **O-2** - the injected engine carries no `nationIncome`, so the planned `settlementOf` throws in three existing tests, and
  A6's four-file list does not hold.

No acceptance box is ticked at this stage: there is no code yet.
