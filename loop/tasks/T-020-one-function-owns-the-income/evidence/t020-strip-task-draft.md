# Draft task text for the strip's third home - for the operator to place on the board

Written at Main's scope ruling of 09:20 EET on 2026-12-08, which kept the strip out of T-020. This is the wording, not a task:
the operator places it, and the architect takes it in the normal order.

---

# T-0XX - the strip draws what the settlement charges

**Requester:** the orchestrator operator (Main), from T-020's scope ruling at 09:20 EET on 2026-12-08.
**Depends on:** T-015 (the corrected economy), T-020 (the settlement and the card read one home).

## Why this task exists

`src/ui/snapshot.mjs:167-176` builds the strip's deltas resource by resource: gold reads `income.income.gold`, food reads
`income.income.food` only through the `foodIsCharged` special case, and the other six read `produced.yield[id]`, the gross
yield. `nationIncome` nets every charge `UPKEEP` carries. So the strip draws two resources net and six gross, and its one
exception asks the engine a question (`Object.hasOwn(UPKEEP, 'food')`) rather than deriving an answer from it. That is a third
home for the income, and it is the one T-020's title promised to remove and could not: after T-020 the settlement and the card
read one function, and the strip still does not.

## In scope

1. **One rule for the strip's deltas, derived rather than named.** Every resource `UPKEEP` charges is drawn net and every
   resource it does not is drawn gross, with no resource named in the drawing.
2. **The food exception removed by that rule**, not restated in a second special case.
3. **A test that bites.** With a temporary third charge in `UPKEEP`, the strip's drawn delta for that resource is net; under the
   pre-task shape it is gross. The mutation is named and proven before it is written down, and the run is recorded with both
   numbers.
4. **What changes on screen, stated before the change.** For gold and food, nothing - both are already net. For the other six,
   nothing today, because `UPKEEP` charges only gold and food: the drawing changes shape, not numbers, until a charge exists. If
   a charge is added later, the strip follows it without a code change.

## Out of scope

- Changing what the settlement or the card reads: T-020 owns that, and this task does not reopen it.
- Adding a charge to `UPKEEP`, which is a balance change, not a drawing one.
- Retuning any yield, upkeep, tax or balance to make the test reachable.

## Definition of done

The criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the test and its mutation.

---

Two notes for whoever places this: the acceptance file needs writing with the criterion above as its single box, and the number
should follow T-020c rather than reuse T-0XX. The reviewer already has the evidence for the claim - its own read of
`snapshot.mjs:167-176` at 09:20 - so the task can cite that rather than re-deriving it.
