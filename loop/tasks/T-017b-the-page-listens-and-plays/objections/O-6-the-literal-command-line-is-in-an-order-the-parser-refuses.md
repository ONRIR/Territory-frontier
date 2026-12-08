# O-6 - the literal command line in D-002 and the plan is in an order the parser refuses

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: plan
Severity: major

Reason: D-002 says the line below is "what the test asserts and the engine accepts or refuses", and the plan's step 4
repeats it as "the literal line the test asserts and the engine reads":

    move <count> <from.q>,<from.r> <to.q>,<to.r> <unit> <playerId>

with the example `move 12 3,4 5,6 infantry P1`. That is not the order the parser reads, and the engine refuses it. The
parser takes the player first: `move ${playerId} ${from} ${to.q},${to.r} ${unit} ${count}` (`src/core/commands.mjs:100`
writes it, `:131` reads `parts[2]` as `from`, `parts[3]` as `to`, `parts[4]` as `unit`, `parts[5]` as `count`). So the
example above parses as playerId `12`, from `3,4`, to `5,6`, unit `infantry`, count `Number('P1')` = NaN, and
`validateCommand` refuses it for a count that is not a positive integer.

The record states in the same sentence that it is written "in the order the parser reads", so the sentence contradicts
itself, and a test written from it would assert a line the engine throws on. This is the one line in the whole plan that
the criterion's test is built on, which is why it is worth a round rather than a note.

Evidence: `decisions/D-002-what-the-send-control-dispatches.md` "The literal command line"; `plan.md` step 4;
`src/core/commands.mjs:85-104` (`commandLine`), `:107-135` (`parseCommandLine`). Run by me at the candidate:

    parseCommandLine('move 12 3,4 5,6 infantry P1')  -> malformed: a move needs a positive integer count, got null
    parseCommandLine('move P1 3,4 5,6 infantry 12')  -> { type: 'move', playerId: 'P1', from: {q:3,r:4}, to: {q:5,r:6}, unit: 'infantry', count: 12 }

Proposed fix: write the line in the parser's order in both places - `move <playerId> <from.q>,<from.r> <to.q>,<to.r>
<unit> <count>`, example `move P1 3,4 5,6 infantry 12` - and say that the test builds the command through `commandLine`
and asserts the string `parseCommandLine` gives back, so the record and the engine cannot drift apart again. Add that
round trip as one line of the test: build, serialise, parse, compare.

## Reviewer verification

Closed by me at `1dd74d80f5`, by running the round trip rather than reading it. `plan.md` step 4 and D-002 now carry
`recruit <playerId> <tile.q>,<tile.r> <unit> <count>`, and the `move` line that stood in the record is in the parser's
order too. At this candidate:

    commandLine({ type: 'recruit', playerId: 'P1', tile: { q: 3, r: 4 }, unit: 'infantry', count: 12 })
      -> recruit P1 3,4 infantry 12
    parseCommandLine('recruit P1 3,4 infantry 12')
      -> { type: 'recruit', playerId: 'P1', tile: { q: 3, r: 4 }, unit: 'infantry', count: 12 }   equal: true

The stale "row list" sentence is gone from step 4. The test the plan describes builds the command, serialises it,
parses it back and compares, which is the fix this objection asked for.
