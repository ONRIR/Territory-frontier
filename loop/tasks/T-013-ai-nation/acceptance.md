# T-013 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## Determinism

- [ ] **A1** The same state and seed produce the same command list twice, byte-identical.

## Legality

- [ ] **A2** Every command the AI issues is legal: over a match of the harness's length, the engine
      refuses none of them.

## A whole match

- [ ] **A3** AI versus AI reaches a decided outcome within the harness's step limit on the demo map,
      twice with the same seed giving byte-identical final state, and a different seed giving a
      different match.

## It plays, it does not stall

- [ ] **A4** Over a match the AI's nation grows: its tile count at the end is greater than at the
      start, and its treasury is never negative at any step.
