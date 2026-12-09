# D-001 - a layer is a domain, and two commits

**Task:** T-022. **Status:** proposed with the plan. **Date:** 2026-12-09.

## The question

Does a new layer enter the engine as more rows in the unit table, or as a domain the unit table can carry? And does
the mechanic and the AI's use of it land together or apart?

## The decision

**A domain field, not a parallel table.** `UNIT_TYPES` gains one additive field, `domain: 'land' | 'air' | 'sea'`,
defaulting to `land`, and the layer's own rules live in one new module (`air.mjs`, `naval.mjs`, `occupation.mjs`).
**Two commits per layer**: the mechanic, then the AI's use of it.

## Why

- One formula, one entry point. `powerOf` is a single formula over B, T, S, E and `supplyAt` is a single entry point;
  a parallel table of air units with its own power function would be a second formula the next task has to keep in
  step, which is the class of failure T-027 and T-028 were both about (one fact, two homes).
- The default is what makes the layer revertible: with no row carrying `domain: 'air'`, every existing unit reads
  `land` and the engine behaves as today. That is the identity test in §7 of the plan.
- Two commits, because the mechanic can be tested without the AI and the AI's use is where the balance question lives.
  A single commit would put a balance change and a rule change in one revert.

## What it costs

One field on eight existing rows (no number changes), one new module per layer, one import site per layer. The AI's
commit touches one rung.

## What would change my mind

If the owner's answer to Q1 is "loitering" - an aircraft that holds a tile - the domain field is still the right
shape, but the aircraft's `speed` and `range` stop meaning what a tank's mean, and the table would need a second set of
columns instead of one field. That is a bigger change and would be argued in the layer's own plan.
