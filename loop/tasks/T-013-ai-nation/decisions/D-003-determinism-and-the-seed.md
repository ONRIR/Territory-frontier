# D-003 - Determinism: seeded tie-breaks, no clock, no `Math.random`

Status: decided. Rev 1, 2026-12-07.

## Context

A1 asks that the same state and the same seed produce a byte-identical command list, and A3 that the
same seed reproduce the final state while a different seed gives a different match. The repository
already has one generator (`src/core/rng.mjs`, T-001) and the engine is already deterministic.

## Decision

- No clock, no `Math.random`, no `Date` anywhere in `src/core/ai.mjs`.
- Every tie the policy meets - two tiles the same cost, two enemy stacks the same power, two directions
  the same distance - is broken by a generator seeded from `(seed, tick, playerId)`. Seeding per nation
  per step means two nations in the same step do not make the same choice from the same tie, and the
  same seed replays the same match exactly.
- Ties that the map itself orders (tile index, unit order) are broken by that order first, so the seed
  only decides what the map leaves genuinely open. A generator that overrode the map order would make
  every run look random for no gain.

## Consequences

- The AI's output is a pure function of `(state, playerId, seed)`; the test for A1 is two calls and a
  byte comparison.
- A different seed must give a different match, which is a real assertion and not a formality: with
  tie-breaks seeded per nation per step, a second seed diverges within the first few steps.
- The harness needs no clock either: the step limit is a count of steps, not a duration.

## Evidence

The determinism test names the mutation that breaks it: a `Date.now()` in the tie-break makes the two
lists differ.
