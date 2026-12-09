# T-027 - Acceptance

- [ ] **A1. Exactly one function computes a nation's income.** The function is named in the plan, and a reader can see from the
  code that no other site computes gross-less-upkeep: `git grep` for the arithmetic finds one home.

- [ ] **A2. Every consumer reads that one function's result.** The settlement, the card, the strip and the AI's affordability
  guard each read it, and each has a test that pins it to the function's own output rather than to a number that happens to
  match.

- [ ] **A3. A test fails if a second computation appears.** Reintroducing an inline subtraction of upkeep outside the one
  function - the exact shape O-7 describes - turns the suite red, and the run that proves it is recorded.

- [ ] **A4. Any two paths agree on any map size.** A property test over generated maps (at least three sizes, more than one
  nation, both a paying and a non-paying treasury) asserts the one function's income equals the ledger's actual net
  movement, and fails if any two computations disagree.

- [ ] **A5. No number moves.** A golden taken at the commit before the change - balance, gross and upkeep on a fixed fixture -
  is asserted unchanged afterwards, and the gate is green on the same suite size plus the new tests.

- [ ] **A6. The change is confined.** Only the income path changes: no rate, no resource, no rule, no UI copy, nothing under
  `docs/`, `README.md`, `loop/state/`, or `tests/adversarial/`.
