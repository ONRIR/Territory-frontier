# T-013 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## Determinism

- [x] **A1** The same state and seed produce the same command list twice, byte-identical.

## Legality

- [x] **A2** Every command the AI issues is legal: over a match of the harness's length, the engine
      refuses none of them.

## A whole match

- [x] **A3** AI versus AI reaches an ending within the harness's step limit on every measured seed - a
      decision or a draw at the limit, both legitimate endings - with at least two of the four seeds
      decided and the drawn seeds named in the record as the churn cases, twice with the same seed
      giving byte-identical final state, and a different seed giving a different match.

## It plays, it does not stall

- [x] **A4** Over a match the AI's nation grows: its tile count at the end is greater than at the
      start, and its treasury is never negative at any step.
