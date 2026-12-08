# T-020 - One function owns the income

Scope note: this task makes the settlement and the card read one home. The strip draws non-gold resources from the gross yield and is not in this task - it is T-026.

**Requester:** the orchestrator operator (Main), at 17:33 EET on 2026-12-07.
**Depends on:** T-015 (the corrected economy). **Queued behind T-019.**

## Why this task exists

T-015's O-5 was fixed by threading `units` through `nationIncome`, which made the card, the chip and the ledger
agree. The reviewer's O-7 says the sentence that closed it - "one number, one home" - is not what the code does:
`stepEconomy`'s affordable branch still builds its own income from `nationYield` and subtracts the gold and food
upkeep inline (`src/core/economy.mjs:395-402`), and `nationIncome` (`:190-199`) computes the same figure for the
two snapshot sites. They agree today because both call the same two functions with the same arguments, and they
stop agreeing the day one of them learns something the other does not - which is how the double charge survived
nine tasks and how the army's upkeep went missing for a round.

The operator's ruling: the sentence and the code have to agree before this is really closed. Two homes described
as one is not acceptable; a second home that is named and kept in step is a decision he makes, not one the round
takes for itself.

## In scope

1. **The affordable branch reads `nationIncome`.** `stepEconomy`'s affordable path takes its `income`, `yield` and
   `upkeep` from `nationIncome` rather than recomputing them, so one function computes the number the settlement
   reports, the card prints and the ledger moves by. If the call site needs the upkeep separately for its own
   report, it takes it from the same call.
2. **The refused branch is untouched.** The short branch keeps its tiles-only arithmetic, which is a different
   number by design (T-009's D-005), and its tests stay green.
3. **A test that would fail if the two computations ever diverged.** Not a test that they agree today: a test
   that makes them differ - a resource or a charge that one home knows and the other does not - and fails, naming
   both numbers. The mutation that must fail it is named and proven.

## Out of scope

- Changing what `income` means, changing the refused branch's arithmetic, or retuning any yield, upkeep, tax or
  balance.
- Touching the card or the chip: T-015's fix is what makes them read the settlement's income, and this task does
  not reopen it.
- Reopening T-015. It is done; this is a separate task with its own criterion.

## Rules that apply to this task

- If the affordable branch cannot take its income from `nationIncome` without changing a rule, the plan says so
  in a decision record, names what keeps the two computations in step, and stops for the operator's ruling. It
  does not weaken the record's claim instead.
- Every claim of agreement ships the mutation that breaks it.

## Definition of done

The criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the test and
its mutation.
