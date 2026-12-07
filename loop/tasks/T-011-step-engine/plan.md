# T-011 plan - the step engine: one deterministic step, and a log that replays it

Revision 1, 2026-12-07. Fourth task of RUN-002. Candidate worktree `.worktrees/architect`.

## What the task asks for

One function that advances a match by exactly one step: apply an ordered command list, record each
command's outcome, settle income and upkeep after them, advance the tick. The same state and the same
log produce the same bytes, so a match can be replayed and later run inside a server tick. Four
criteria: one step and byte-identical determinism, refusals that change nothing and do not stop the
rest, a replayable log that round-trips, and a byte form that carries the tick, the buildings, the
stocks and the units.

## What exists

`src/core/expansion.mjs` (`canExpand`, `expand`), `src/core/buildings.mjs` (`build`, `upgrade`),
`src/core/economy.mjs` (`stepEconomy`, `applyIncome`, `taxOf`, `TAX_LEVELS`), `src/core/serialize.mjs`
(the canonical byte form), `src/core/rng.mjs` and `src/core/map.mjs` (a seed and a pure generator).
Every rule a command needs exists; nothing sequences them, nothing counts a tick, and no state object
holds the systems together.

## Approach

**1. The state** (D-001). A match is a plain object: `{ map, ownership, ledger, treasury, buildings,
units, taxLevels, tick }`. `createState({ width, height, seed, players, budget })` builds one from a
seed alone - map from the seed, one start tile per nation, an empty building store, no units, a medium
tax level for every nation, tick 0 - so a replay needs nothing but the setup arguments and the log.

**2. The commands** (D-002). `src/core/commands.mjs` defines the four types in scope - `expand`,
`build`, `upgrade`, `end-step` - as plain objects with a type, a player and their arguments, plus one
validator that checks the shape before anything is applied and one canonical text line per command.
`recruit` and `move` are not in the list: their rules arrive with T-012, and the task's own rule says a
command type joins the list only when its rule exists.

**3. The step** (D-003, D-004). `step({ state, commands })` applies each command in order through the
module that owns its rule, records `{ index, type, playerId, ok, reason?, ... }` per command, settles
income and upkeep for the nations that issued `end-step`, and advances the tick by exactly one. A
refused command writes nothing and the step continues; the step never leaves a half-applied command
because every command is a single call into a module whose own refusals are decided before its writes.

**4. The log** (D-006). `serializeLog(log)` and `parseLog(text)` in `src/core/commandlog.mjs`: one line
per command, one `step` header per step, integers only, and `parseLog(serializeLog(log))` deep-equals
`log`. `replay({ setup, log })` builds a state from the setup and applies every entry, so a replayed
match and the original produce the same bytes.

**5. The byte form** (D-005). `serializeState` gains an optional `tick` and an optional `units` list:
`tick:` as the first line when present, `unit:` lines after the building lines. Both are optional, so a
caller that passes neither gets exactly the bytes T-001 to T-010 produced, and the existing tests do not
move.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The state object, what `createState` derives from a seed, and why the tax level lives in the state rather than in a command. |
| D-002 | The four command types, their argument shapes, and the validator that runs before anything is applied. |
| D-003 | Where settlement happens: the `end-step` command, one nation at a time, in sorted order, with the tick advancing regardless. |
| D-004 | Refusal atomicity: what a refused command may not change, and why the step continues past it. |
| D-005 | The byte form's two new lines, their positions and order, and what a unit record is here while T-012 owns what a unit does. |
| D-006 | The log's text form, its round-trip, and what replay equality means. |

## Test plan

`tests/unit/commands.test.mjs` and `tests/unit/simulation.test.mjs`, one test per criterion, named for it:

- **A1**: two states built from the same seed, stepped with the same command list, produce byte-identical
  state; the tick is exactly one higher; and a second step on the same state lands on tick 2.
- **A2**: a log of a refused expand, a legal expand and a refused build applies exactly the legal one -
  both refusals report a reason and the byte difference between start and end is exactly the tick line,
  the one tile line the expand claimed and the one player line its cost changed.
- **A3**: two `end-step` commands in opposite orders produce the same final bytes (settlement order is
  the log's, and nothing reads another nation's stocks); a three-step log run through the engine, then
  replayed from the same setup through
  `parseLog(serializeLog(log))`, reproduces the same bytes; the parsed log deep-equals the original; and
  a log with a step at the wrong tick is refused rather than silently applied out of order.
- **A4**: two states differing only in the tick, only in one building, only in one stock and only in one
  unit each produce different bytes, and two identical states are byte-identical; a state with no tick
  and no units still serialises to exactly what T-010's tests assert.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | simulation "A1: one step advances the tick and the same seed and log give the same bytes" |
| A2 | simulation "A2: a refused command changes nothing and does not stop the one after it" |
| A3 | simulation "A3: a log replays to the same bytes and round-trips through its own text" |
| A4 | simulation "A4: the byte form carries the tick, the buildings, the stocks and the units" |

## Risks, and what is done about it

- **A placeholder in the byte form.** Units do not exist yet and A4 requires them in the bytes. The form
  is fixed here (`unit:player:q,r:type:count`), the record says T-012 owns what a unit is, and the test
  proves a differing unit list changes the bytes - so the line is exercised, not reserved.
- **Two meanings of "the demo world".** `src/ui/screen.mjs` builds a display fixture with 40-tile
  territories. `createState` is the match opening and is not that fixture; D-001 says which is which, so
  T-014 cannot open a match through the demo's shortcut by accident.
- **Settlement hidden inside a step.** If income settled on every step regardless of commands, A2's
  "differs only by that command and the tick" could not hold and a log would not describe its own
  economy. D-003 makes settlement the `end-step` command's, which is why it is a command at all.
- **Order dependence between nations.** Two nations settling in map-iteration order would make bytes
  depend on insertion order. D-003 sorts by player id, and the test runs the same log with the players
  given in the opposite order and asserts the same bytes.
- **A second determinism claim that is only a claim.** The A1 test compares serialised bytes, not object
  identity, and the A3 test compares a replay against the first run's bytes rather than against itself.

## Not doing

No combat, units' rules, rendering, networking, persistence, wall-clock timing, or any change to the
economy, buildings, supply, expansion or the map.
