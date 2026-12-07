# T-011 - The step engine: one deterministic step, and a log that replays it

**Requester:** the orchestrator operator, on the owner's instruction (RUN-002).
**Depends on:** T-008, T-009, T-010 (the systems a step applies).

## Goal

One function that advances a match by exactly one step: it applies an ordered list of commands,
records each one's outcome, settles income and upkeep after them, and advances a tick counter. The
same state and the same log produce the same bytes, so a match can be replayed and can later run
inside a server tick.

## Where this comes from

Section 14's technical rules (the server is authoritative, every match has an id, events are saved
periodically, a match resumes after a disconnect), `docs/design/decisions.md` D-004 (the owner's match
rules, which supersede the design document's 25-minute quick match in section 12.5: no fixed match time,
a match ends on total map control, a surrender or a peace vote, typically 8 to 10 minutes), and
`docs/design/decisions.md` D-003 (determinism is a hard rule).

## In scope

1. `src/core/commands.mjs`: the command list - expand, build, upgrade, end step - each a plain object
   with a type and its arguments, validated before anything is applied. `recruit` and `move` join the
   list with T-012, when their rules exist.
2. `src/core/simulation.mjs`: `step({ state, commands })` returning the new state, applying the
   commands in order, recording each outcome (applied, or refused with a reason), settling income and
   upkeep after them, and advancing the tick by exactly one.
3. The atomicity rule, stated and tested: a refused command changes nothing and does not stop the
   commands after it, and the step never leaves a half-applied command.
4. A command log: a step's tick and commands in serialisable form, replayable, with replay equality
   against the state the same log produced the first time.
5. Serialisation: the canonical byte form grows to carry the tick, the buildings, the resource stocks
   and the units, sorted and integer-only like T-001's.

## Out of scope

- The rules themselves: T-008 to T-012 own them, this task only sequences them.
- Any real-time clock, frame loop or wall-clock timing. One step is one turn today and one server tick
  later, and nothing here assumes a duration.
- Networking, persistence, accounts, rendering.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: no clock, no `Math.random`, integers only; a log replayed twice is the same bytes.
- No placeholder inside a formula: a command type is in the list only when its rule exists. A command
  that needs a system which does not exist yet joins the list with that system's task.
- The gate is `node --test "tests/**/*.test.mjs"`.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites
the tests it ran.

## Why this id

Fourth in RUN-002: it is the skeleton the rest plugs into, and it is what makes a match - rather than
a state - the thing the loop can test.
