# D-006 - a landing is a fight from water, at a stated penalty

**Task:** T-022. **Status:** adopted on the owner's decision of 2026-12-09 (relayed by Main), answering Q6. **Date:** 2026-12-09.

## The question

How does a force get from the sea onto land: a fight from water onto an adjacent land tile with a penalty, or an
embark/disembark step that costs a turn and cannot be interrupted?

## The decision

**A landing is a fight from water onto an adjacent land tile, with a penalty of 0.85 on the landing attacker's `P`.** The
fleet is a stack on a water tile, which the existing stack functions already read; the landing calls the existing
`resolveFight` with a fifth factor supplied by `naval.mjs`.

## Why

- It reuses the one fight the engine has. `P = B x T x S x E` becomes `P = B x T x S x E x L`, with `L = 85` for a landing
  attacker and 100 for everyone else, so the fight stays exact integers and a test can assert a `P` by name.
- No new unit state. The alternative needs a per-unit "at sea" flag that has to be serialised, tested, taught to the AI,
  and read by every path that walks `recordsAt`.
- The AI needs no new planning: a landing is a legal move it can already evaluate by trying it, which is how `decide`
  works today.

## What it costs

A unit type for the fleet with `domain: 'sea'` (the plan's additive field, defaulting to `land` so the other eight types
are untouched), one penalty constant, one rule test at the edges (a landing onto water refused, a landing onto an unowned
land tile refused, a landing onto a defended tile fought at 85).

## What would change my mind

If the owner wants the crossing itself to be a moment a player can be caught in - an army in the water, interruptible -
that is the embark/disembark step, it can be added on top of this without undoing it, and it is a second task with its own
cost. This decision does not refuse it; it does not need it to make a landing work.

## Amendment, 2026-12-09: no capture, and no troops ashore

The owner narrowed this decision the same day, after the contradiction between D-006 and D-008 was put to him: **a fleet
attacks the coast from water; it does not take the tile and it does not put troops ashore.** The fight this decision
describes is therefore a fight against the stack on the coastal tile, not a fight for the ownership of it.

- The attacker keeps **85%** of its power, which is what the 0.85 factor means: it loses 15%. `L = 85` for a fleet
  attacking from water, `100` everywhere else.
- A won fight at the coast reduces the defender's stack and enables a blockade of the source behind that coast. It does
  not change ownership, in either direction.
- No army ever enters a water tile, so D-008's "no transport" stands unchanged.
- What is refused is unchanged: an attack onto water, and an attack onto an unowned land tile.

The rest of this document stands: the reuse of `resolveFight` with the fifth factor, the refusal of the embark/disembark
alternative, and the cost estimate. What changed is the outcome of a won fight at the coast.
