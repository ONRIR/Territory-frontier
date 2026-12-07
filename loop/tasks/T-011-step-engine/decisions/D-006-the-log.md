# D-006 - The log: one line per command, and replay equality

**Decision.** A log is an array of step entries, each `{ tick, commands: [...] }`. Its text form is one
header line per step and one line per command:

```
step 1
expand p1 3,4
build p1 5,6 city 1
end-step p1
step 2
expand p2 10,9
```

`serializeLog(log)` writes it; `parseLog(text)` reads it back to the same array of objects, and
`parseLog(serializeLog(log))` deep-equals `log`. `replay({ setup, log })` calls `createState(setup)`, then
applies each entry with `step`, and refuses a log whose entry does not carry the tick the state is about
to become - a log applied out of order is a bug, not a game.

**Why text and not JSON.** The canonical byte form is a line-based text with a fixed field order, and the
log has to be comparable with it in the same way: two logs that mean the same thing must be the same
bytes. A text form with sorted, fixed fields gives that; JSON would depend on key order and quoting.

**Why replay takes a setup rather than a state.** A replay that starts from a state object cannot prove
the state was reachable from a seed, which is the whole point of determinism here. `setup` is exactly the
arguments `createState` takes - `{ width, height, seed, players, budget }` - so a replay is a claim about
the seed and the log and nothing else.

**What replay equality means.** `serializeState` of the replayed state equals `serializeState` of the
state the original run produced, compared as strings. Not object identity, not a summary: the canonical
bytes, which is the only comparison this repository accepts as proof of determinism (D-003, D-006).

**What the log does not carry.** No timestamps, no durations, no server ids: one step is one turn today
and one server tick later, and nothing in the log assumes a duration. A match id and a save interval
belong to the server, which is a later task's problem, not this format's.

## Revision 2 - a log is consecutive, in the writer as well as the reader (R-1 note 1)

`serializeLog` accepted `[{tick: 1}, {tick: 3}]` and wrote `"step 1\nstep 3"`, which `parseLog` then
refused: the round-trip property held only for the logs that can replay, and the two functions disagreed
about what a log is. The writer now refuses a gap - the first step is 1 and each one follows the last -
so the property is true for every log the writer accepts, and the error names the step it expected. The
reader keeps its own check; both say the same thing, and `replay` refuses an entry whose tick is not the
one the state is about to become.
