# T-019 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.
Every box needs at least one test that would fail without the work.

## A state that can show a divergence

- [ ] **A1** A screen test draws a state that carries, at the same time, units that cost upkeep, a building that
      changes the yield, and a tax level that is not the default - and asserts in that state that the card's drawn
      income per turn, the chip's drawn delta and the ledger's movement are one number.

## The army is in the number

- [ ] **A2** In that same state the card's drawn upkeep accounts for the army's upkeep, so the card's own income
      and upkeep cannot disagree with each other.

## The test bites

- [ ] **A3** The test names the mutations that must fail it - at least one per surface, covering the army dropped
      from the income, the building's yield dropped and the tax level ignored - and each named mutation is proven
      to fail the test before it is written down. A mutation that stays green is removed and the reason recorded.

## Read, not transcribed

- [ ] **A4** Every expected value is read from the drawn screen or from the step's own report; the state is built
      through the same snapshot path the screen uses; and nothing is retuned to make the state reachable.
