# T-020 - one function owns the income: plan

Written before any code, from the code in this worktree. Every line reference was read, not recalled.

## 1. What the task says, and what the code does today

T-015 closed its O-5 by threading `units` through `nationIncome`, which made the card, the chip and the ledger agree. The
reviewer's O-7 then said the sentence that closed it - "one number, one home" - is not what the code does, and the operator
ruled that the sentence and the code have to agree before the task is really closed.

The two homes, as they stand at `src/core/economy.mjs`:

- `nationIncome` (`:190-203`) calls `nationYield`, calls `nationUpkeep`, and subtracts every key the upkeep object carries:
  `for (const resource of Object.keys(cost.upkeep)) income[resource] = gross.yield[resource] - cost.upkeep[resource];`
- `stepEconomy`'s affordable branch (`:395-402`) calls `nationYield` itself, then subtracts two charges **by name**:
  `income.gold -= full.upkeep.gold; income.food -= full.upkeep.food;`

They agree today, and the reason is worth stating precisely because it is the whole point of the task: `UPKEEP`
(`:79-83`) carries exactly two keys, `gold` and `food`, and the branch happens to name exactly those two. The branch does not
derive its answer from the upkeep object; it restates it. Add a third charge to `UPKEEP` - which is how a charge gets added -
and `nationIncome` subtracts it while the settlement does not, and the card, the chip and the ledger part company again. That
is the same shape as the double charge that survived nine tasks and the army's upkeep that went missing for a round: two
places computing one number, agreeing by coincidence.

## 2. The change

One function call, in one branch:

```
  // affordable branch, today
  const gross = nationYield({ map, ownership, playerId, taxLevel, buildings });
  if (!gross.ok) return gross;
  const income = { ...gross.yield };
  income.gold -= full.upkeep.gold;
  income.food -= full.upkeep.food;
  return { ok: true, idle: false, upkeep: full.upkeep, yield: gross.yield, income };

  // after
  const net = nationIncome({ map, ownership, playerId, taxLevel, buildings, units });
  if (!net.ok) return net;
  return { ok: true, idle: false, upkeep: net.upkeep, yield: net.yield, income: net.income };
```

The returned shape is unchanged - `{ ok, idle, upkeep, yield, income }` - so `applyCommand`'s settlement branch
(`src/core/simulation.mjs:82-102`), the AI's arithmetic and every existing test read the same object they read before. The
`full` computed at the top of `stepEconomy` stays: the affordability check and the refused branch both use it, and neither is
touched (A1's second sentence, and the task's in-scope point 2).

**No decision record is needed**, and the reason is the task's own rule: the branch can take its income from `nationIncome`
without changing any rule. `nationIncome` returns exactly the three things the branch reports, it subtracts the same charges
in the same integer arithmetic, and the refused branch's different number is untouched. If that turns out to be false when the
test runs, the plan is wrong and the round stops rather than weakening the claim.

## 3. The test, and what it reads

New file `tests/unit/economy-one-home.test.mjs`, in a state that carries both charges at once - `demoState` plus two infantry
and a factory, with `p1` at high tax, the same fixture shape T-019 established:

1. **The settlement's report is the income function's answer.** One `end-step` command for `p1`, and the outcome's `income`
   is deep-equal to `nationIncome(...).income` computed on the state as it stood before the command - same keys, same values.
   The key-set comparison is the part that makes a future third charge a red test rather than a silent second home.
2. **The drawing is the same number.** The strip's drawn gold delta (`data-resource="gold" data-part="delta"`) and drawn food
   delta (`data-resource="food" data-part="delta"`) equal the settlement's reported `income.gold` and `income.food`. Both
   readings are `<text>` nodes the drawing already carries, parsed with the round-trip guard T-019's test uses so a `1.2K`
   suffix cannot be read as `12`.
3. **The ledger moved by it.** The gold balance moves by `income.gold` across the settlement, which is the third surface the
   original sentence was about.

The food charge is the one that makes this test worth writing: it is the second key of `UPKEEP`, it is population-driven so
every fixture has it, and a settlement that names only `gold` is exactly the second home this task exists to remove.

## 4. The mutation that must fail it, and one that will not

**M1, named and proven before it is written down**: in the affordable branch, subtract only the gold charge -
`income.gold -= net.upkeep.gold;` and no food line, the shape the old code had when it forgot a charge. The settlement then
reports a food income higher than `nationIncome`'s and higher than the drawn food delta, and the test fails naming both numbers.
Recorded in `loop/tasks/T-020-one-function-owns-the-income/evidence/t020-mutations.out.txt` with its command and its failing
assertion, landed with the code.

**M2, expected to stay green, and why that is worth recording**: revert the branch to the pre-T-020 shape - `nationYield` plus
two charges named by hand. It passes, because the two names happen to be the two keys. It is not the mutation that proves
anything, and it is recorded as an observation rather than presented as a passing mutation: it is the measurement that shows the
old shape agreed by coincidence rather than by construction, which is the reviewer's O-7 in one run. If M2 fails, that is a
finding too, and the plan's section 2 claim is wrong.

## 5. Acceptance mapping

| box | what proves it |
| --- | --- |
| A1 | the settlement's income deep-equal to `nationIncome`'s for the same state, the drawn gold and food deltas equal to it, the ledger movement equal to it, and M1 failing with both numbers named; the refused branch's tests stay green because the branch is untouched |

## 6. Risks

- **One more `nationYield` call per settlement.** The affordable branch now calls `nationIncome`, which calls `nationYield`
  and `nationUpkeep` again, where it used to call `nationYield` once. The step already calls both at the top of `stepEconomy`
  for the affordability check, so this is one extra pass over the nation's tiles per nation per step. Measured before it is
  claimed harmless: the four-seed harness in `src/core/match.mjs` is the number to watch, and the plan says so rather than
  asserting it.
- **The refused branch must not move.** Its arithmetic is a different number by design (T-009's D-005) and its tests
  (`tests/unit/economy.test.mjs`) are the guard. The plan touches the line above it and nothing in it.
- **`income` gains no key and loses none.** A `deepEqual` over the object is what holds this; if the settlement's report ever
  carries a resource the income function does not, the test fails rather than the two drifting quietly.
