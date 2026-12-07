# D-002 - Legality by construction: validate on a clone advanced by this step's orders

Status: decided. Rev 1, 2026-12-07.

## Context

A2 asks that over a match of the harness's length the engine refuses none of the AI's commands. The
engine refuses a command for reasons the AI can only know by asking it: a tile already bought by the
other nation, a stack already moved, a recruit a nation cannot pay for, a settlement it cannot afford.

The obvious approach - plan against the state as it stands at the start of the step - is what the first
probe did, and it failed loudly: at a starting budget of 400 the two nations planned the same tiles and
the engine refused 45 commands in the first step alone (`probe-opening.mjs`).

## Decision

Each nation's `decide` receives the state and works on a **clone** of it, applying the commands it has
already decided for this step to that clone as it goes. A candidate command is kept only when the
engine's own command handler accepts it on the clone.

The oracle is the engine, not a second copy of its rules. The clone is `cloneState`, built from the
modules the engine already publishes; if the engine's rules change, the AI's notion of legality changes
with them and there is nothing to keep in step.

## Consequences

- Legality is a property of the construction, so A2 is a test of the harness rather than a hope about
  the policy: play a full match and assert the engine refused nothing.
- The AI is order-dependent within a step in exactly the way the engine is, which is the same order the
  harness applies, so a two-nation match is a fair match.
- Cost: one clone and one engine call per candidate command. At the scale of a 40-step match that is
  cheap enough for the gate, and the alternative - a hand-written legality model - is a second
  implementation of the rules and a permanent source of drift.

## Evidence

`evidence/probe-policy.mjs`: 0 to 2 refusals over a thirty-step two-nation match with the clone, both of
them the economy refusing a bankrupt nation's settlement, against 45 in one step without it.
