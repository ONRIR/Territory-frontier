# T-028 - Acceptance

- [x] **A1. Every decision is identical.** On fixed fixtures at 4,000, 8,000 and 16,000 cells, at least three seeds, both
  nations, the orders `decide()` returns after the change equal the orders the pre-change build returned, element for
  element, and the comparison is a test, not a reading.

- [x] **A2. The scan stops repeating.** The plan names the site and the change; `git grep` shows the expand rung no longer
  rescans the whole map per accepted order, and the profile's self time for `ownedTiles` and `parseKey` in the scan
  collapses (before/after profile figures, same script, same box).

- [x] **A3. The cost falls by a measured amount.** A ten-rep median for one decision at 4,000 and 8,000 cells, before and
  after, on the same box, both figures in the record with the box and its speed relative to the 2026-12-07 box named. The
  plan states its target and the floor below which the task has failed.

- [x] **A4. The rules are the same expressions.** The candidate filter, the score, the tie-break, the budget and the rung
  order are unchanged; a fixture with deliberate ties pins the chosen tile, so a tie-break that silently changed order
  turns the suite red.

- [x] **A5. A refused candidate still leaves the state byte-identical.** T-020c's A13 holds: the canonical state before and
  after a refused candidate is the same bytes.

- [x] **A6. The change is confined.** No rate, no rule, no resource, no UI copy, no second key format; nothing under `docs/`,
  `README.md`, `loop/state/`, `tests/adversarial/`; the gate is green on the same suite size plus the new tests.
