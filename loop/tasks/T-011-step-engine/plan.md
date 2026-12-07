# T-011 plan - the step engine: one deterministic step, and a log that replays it

Revision 2, 2026-12-07. Fourth task of RUN-002. Answers R-0-plan's four objections in the records and
adds the owner's map-control predicate this task was assigned. Candidate worktree `.worktrees/architect`.

## What the task asks for

One function that advances a match by exactly one step: apply an ordered command list, record each
command's outcome, settle income and upkeep after them, advance the tick. The same state and the same
log produce the same bytes, so a match can be replayed and later run inside a server tick. Four
criteria: one step and byte-identical determinism, refusals that change nothing and do not stop the
rest, a replayable log that round-trips, and a byte form that carries the tick, the buildings, the
stocks and the units.

## What changed in revision 2

- **O-1**: a settlement that goes idle is an *applied* settlement with a shortfall, not a refusal. The
  outcome shapes are now fixed in D-003 and D-004 says exactly which outcomes may move stocks.
- **O-2**: `mapController({ map, ownership })`, the owner's win-condition predicate, is in the plan, in
  D-007, and in the test list. It is derived, so it is in neither the state nor the byte form.
- **O-3**: a second `end-step` for a nation already settled in the same step is refused.
- **O-4**: `step` mutates the state in place and returns that same object, stated in D-001 and asserted
  in A1.
- **Notes**: `task.md`'s section 12.5 citation is superseded by the owner's rule and nothing here depends
  on it (see the last section); unit lines sort with `count` in the key and the serialiser refuses a
  duplicate; D-002's `malformed:` prefix is kept exactly.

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
`step` **mutates the state it is given and returns that same object**; a caller that needs the previous
bytes serialises before stepping.

**2. The commands** (D-002). `src/core/commands.mjs` defines the four types in scope - `expand`,
`build`, `upgrade`, `end-step` - as plain objects with a type, a player and their arguments, plus one
validator that checks the shape before anything is applied (its reasons all start `malformed:`) and one
canonical text line per command. `recruit` and `move` are not in the list: their rules arrive with
T-012, and the task's own rule says a command type joins the list only when its rule exists.

**3. The step** (D-003, D-004). `step({ state, commands })` applies each command in order through the
module that owns its rule and records one outcome per command. The outcome's `ok` is `true` when the
command took effect - **including an idle settlement, which takes effect at the tiles-only rate** - and
`false` only when nothing was written. A refused command never stops the ones after it. The tick
advances by exactly one at the end of the step whatever happened, including a step where every command
was refused.

**4. The map-control predicate** (D-007). `mapController({ map, ownership })` answers the owner's win
condition - the nation that owns every tile that has an owner, or `null` - as a pure function of the map
and the ownership. It is derived, so it is in neither the state nor the byte form, and T-012, T-013 and
T-014 read it from here.

**5. The log** (D-006). `serializeLog(log)` and `parseLog(text)` in `src/core/commandlog.mjs`: one line
per command, one `step` header per step, integers only, and `parseLog(serializeLog(log))` deep-equals
`log`. `replay({ setup, log })` builds a state from the setup and applies every entry, so a replayed
match and the original produce the same bytes.

**6. The byte form** (D-005). `serializeState` gains an optional `tick` and an optional `units` list:
`tick:` as the first line when present, `unit:` lines after the building lines, sorted by player, `q`,
`r`, type and count, with a duplicate key refused. Both are optional, so a caller that passes neither
gets exactly the bytes T-001 to T-010 produced.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The state object, what `createState` derives from a seed, why the tax level lives in the state, and the mutation contract: `step` mutates in place and returns the same object. |
| D-002 | The four command types, their argument shapes, and the validator that runs before anything is applied, with its `malformed:` prefix. |
| D-003 | Where settlement happens, the three settlement outcomes (paid, idle with a shortfall, refused), and why a second `end-step` in one step is refused. |
| D-004 | Refusal atomicity: `ok: false` means nothing was written, which outcomes may move stocks, and why the step continues past a refusal. |
| D-005 | The byte form's two new lines, their positions and order, the unit key, and the duplicate refusal. |
| D-006 | The log's text form, its round-trip, and what replay equality means. |
| D-007 | The map-control predicate: the owner's rule, its edge cases (no owner at all, one nation, unowned tiles), why it is derived, and who reads it. |

## Test plan

`tests/unit/commands.test.mjs` and `tests/unit/simulation.test.mjs`, one test per criterion, named for it:

- **A1**: two states built from the same seed, stepped with the same command list, produce byte-identical
  state; the tick is exactly one higher; and the mutation contract holds - `step` returns the very object
  it was given, a byte snapshot taken before the step still reads the old tick afterwards, and a second
  step on that same object lands on tick 2.
- **A2**: a log of a refused expand, a legal expand and a refused build applies exactly the legal one -
  both refusals report a reason and the byte difference between start and end is exactly the tick line,
  the one tile line the expand claimed and the one player line its cost changed.
- **O-1's case, inside A2's criterion**: a nation whose gold is under its upkeep ends its step and the
  outcome is `ok: true, idle: true` with the shortfall named; its stocks move by exactly the tiles-only
  yield less the food upkeep, no stock goes negative, and the building's production is not in the numbers.
- **O-3's case**: two `end-step` commands for one nation in one step settle once; the second is refused
  with a reason and the stocks are what the first settlement left.
- **A3**: two `end-step` commands for different nations in opposite orders produce the same final bytes; a
  three-step log run through the engine, then replayed from the same setup through
  `parseLog(serializeLog(log))`, reproduces the same bytes; the parsed log deep-equals the original; and
  a log with a step at the wrong tick is refused rather than applied out of order.
- **A4**: two states differing only in the tick, only in one building, only in one stock and only in one
  unit each produce different bytes; two identical states are byte-identical; a duplicate unit key is
  refused rather than written twice; and a state with no tick and no units still serialises to exactly
  what T-010's tests assert.
- **D-007's predicate**: one nation owning every owned tile answers that nation even with unowned land
  left; two nations answer `null`; no owner at all answers `null`.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | simulation "A1: one step advances the tick, the same seed and log give the same bytes, and the step mutates the state it is given" |
| A2 | simulation "A2: a refused command changes nothing and does not stop the one after it" + "A2: an idle settlement is applied, not refused" |
| A3 | simulation "A3: a log replays to the same bytes and round-trips through its own text" |
| A4 | simulation "A4: the byte form carries the tick, the buildings, the stocks and the units" |
| D-007 | simulation "mapController: the owner's win condition, with one nation, two nations and unowned land" |

## Risks, and what is done about it

- **A placeholder in the byte form.** Units do not exist yet and A4 requires them in the bytes. The form
  is fixed here (`unit:player:q,r:type:count`), the record says T-012 owns what a unit is, and the test
  proves a differing unit list changes the bytes - so the line is exercised, not reserved.
- **Two meanings of "the demo world".** `src/ui/screen.mjs` builds a display fixture with 40-tile
  territories. `createState` is the match opening and is not that fixture; D-001 says which is which, so
  T-014 cannot open a match through the demo's shortcut by accident.
- **A refusal that moves stocks.** This is what O-1 found. The outcome shapes in D-003 and the rule in
  D-004 now make `ok: false` mean "nothing was written", and the idle-settlement test pins the case that
  no other test could reach.
- **Settlement hidden inside a step.** If income settled on every step regardless of commands, A2's
  "differs only by that command and the tick" could not hold and a log would not describe its own
  economy. D-003 makes settlement the `end-step` command's, which is why it is a command at all.
- **A win condition that fires at tick 0.** `mapController` answers the owner's predicate exactly, and a
  one-nation match is that nation's from the start. That is the rule, not a bug; D-007 says so and says
  that what *ends* a match - the command, the screen, the vote - is not this task's.
- **A second determinism claim that is only a claim.** The A1 test compares serialised bytes, not object
  identity, and the A3 test compares a replay against the first run's bytes rather than against itself.

## On `task.md`'s section 12.5 citation

`task.md`'s "Where this comes from" cited section 12.5's 25-minute quick match. The owner's decision
`docs/design/decisions.md` D-004 supersedes it, and **the citation was corrected in `4cd0943`** - an
`orchestrator:` commit naming Main as authoriser and recorded as A-008 in `loop/state/approvals.json` - so
the task file now names D-004 and his rule. Nothing in this plan ever depended on the figure: T-011 has no
time budget at all.

## Mutations run in the code round

Each mutation was applied to the code, the two new test files were run, and the file was restored
byte-identical afterwards. The gate on the restored tree is 157 pass, 0 fail.

| Mutation | What failed |
|---|---|
| the tick advances by two | A1, and every byte comparison after it |
| a refusal ends the step (`commands.splice` past it) | A2: the command after the refusal was never applied |
| an idle settlement recorded as `ok: false` | A2's idle case: the settlement took effect, so it is not a refusal |
| the idle branch allowed to pay the full income | A2's idle case: the tiles-only assertion |
| a second `end-step` allowed | O-3: the second settlement moved the stocks |
| the `tick:` line dropped from the byte form | A1 and A4 |
| a duplicate unit key allowed | A4's duplicate refusal |
| `mapController` ignoring the second owner | D-007's two-nation case |
| the `malformed:` prefix dropped | the command tests, four of them |
| `replay` not checking the entry's tick | A3's out-of-order refusal |

## Not doing

No combat, units' rules, rendering, networking, persistence, wall-clock timing, or any change to the
economy, buildings, supply, expansion or the map.
