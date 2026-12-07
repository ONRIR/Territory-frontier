# T-013 - One AI nation that can play a whole match

**Requester:** the orchestrator operator, on the owner's instruction (RUN-002).
**Depends on:** T-008 to T-012 (everything it commands).

## Goal

A deterministic opponent: each step it looks at the state and returns a command list for its nation -
expand, build, recruit, move, attack - so a match can be played and replayed without a human, and so
the loop can test a whole match inside the gate.

## Where this comes from

Section 21, which puts a playable prototype first and a prototype needs an opponent, and section 10
(the AI system), of which this task takes only the part a prototype needs: one policy that plays
legally and to a decision. Section 17 puts the full AI system in Phase 5; the difficulty levels,
personalities, coalitions and learning of section 10 are not this task.

## In scope

1. `src/core/ai.mjs`: one policy that returns a command list for a nation each step from the state and
   a seed: it spends what it earns, expands when it can, builds when it has a surplus, recruits, and
   attacks when its own power estimate favours it.
2. Determinism: the same seed and the same state produce the same commands; no clock, no
   `Math.random`.
3. A match harness: an AI-versus-AI match runs under T-011's engine to a decided outcome - one nation
   owns every land tile, or a nation has neither units nor income - and the same seed reproduces the
   same final bytes.

## Out of scope

- Diplomacy, coalitions, difficulty levels, personality and learning.
- Any UI for the AI, and any change to the rules it plays by.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: no clock, no `Math.random`, no dependence on iteration order; the same seed is the same
  match.
- No placeholder inside a formula: the AI's power estimate reads the real units, terrain and supply,
  not an assumed strength.
- The gate is `node --test "tests/**/*.test.mjs"`.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites
the tests it ran.

## Why this id

Sixth in RUN-002: it is the first consumer of every rule before it, and the only way to prove the
whole loop of rules fits together without a human playing.
