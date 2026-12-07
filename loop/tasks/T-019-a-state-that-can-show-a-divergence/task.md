# T-019 - A drawn state that can show a divergence

**Requester:** the orchestrator operator (Main), at 17:25 EET on 2026-12-07.
**Depends on:** T-014 (the screen and the snapshot that draws it), T-015 (the corrected economy). **Queued behind T-016.**

## Why this task exists

Twice now the same number has been computed in two places and the two have drifted apart with nothing to show
for it, because the state the screen tests draw cannot express the difference. The demo state owns no units, no
buildings and a default tax level, so an income computed with the army left out and an income computed with it
come to the same value in that state. The card printed `+47` where the settlement and the ledger moved `37` and
every test in the gate stayed green, because nothing ever drew a state where the two computations could disagree.

The operator's ruling on T-015's O-5: this is the general form of that fix, and it gets its own task rather than
riding on the next bug. A screen test that draws a state with all three - units, buildings and a non-default tax
level - is what stops a demo state from hiding a divergence again.

## In scope

1. **One state that has all three.** A screen test whose drawn state carries an army that costs upkeep, a
   building that changes the yield, and a tax level that is not the default - all three at once, in the state the
   screen draws, not in a hand-built fixture beside it.
2. **The assertion, in that state.** The card's drawn income per turn, the chip's drawn delta and the ledger's
   movement are one number, and the card's own drawn upkeep accounts for the army.
3. **Mutations that bite.** The test names the mutations that must fail it, at least one per surface - the army
   dropped from the settlement's income, the building's yield dropped, the tax level ignored - and each is proven
   to fail before it is written down.

## Out of scope

- A second copy of the economy inside the test, or expected values transcribed into the test rather than read
  from the drawn screen.
- Changing the demo state itself, or retuning a seed, board, upkeep, yield, tax or balance to make the state
  reachable.
- Any new screen feature. If the state cannot be drawn through the existing snapshot path, the plan says so and
  stops for a ruling.

## Rules that apply to this task

- Every expected value is read from the drawn screen (`data-value-for`) or from the step's own report, never typed
  into the test from a document.
- Every named mutation must bite. A mutation that stays green is removed and the plan says why (O-6).
- The state must be built through the same path the screen uses, so the test fails when the screen stops drawing
  what it says it draws.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the test and
the mutation results.
