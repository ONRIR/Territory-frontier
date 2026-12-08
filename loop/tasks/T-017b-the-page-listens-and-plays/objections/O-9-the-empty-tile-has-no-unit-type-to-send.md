# O-9 - on an empty tile the press has no unit type, and the default selected tile is one

Status: RESOLVED
Raised by: reviewer
Round: 3
Target: plan
Severity: minor

Reason: D-002 decides the count on an empty tile - "the count is 1, because `recruit` refuses a count below one and a
press that sends nothing is not a press that sends" - and never says which type that one unit is. Its rule for the type
is "the type with the most units on the selected tile ... ties broken by `UNIT_TYPE_NAMES` order", which is total only
if the tie-break is read as running over the engine's eight types when the tile holds none. The record does not say
that, and the plan's step 4 repeats the count without the type.

This is not a corner case: `selectedTile` falls back to the nation's first owned tile (`src/ui/screen.mjs:219-232`),
which is an owned tile, not a tile with an army on it. A press on the control in a fresh demo state is a press on a
tile with no units, so the first press a player ever makes is the undefined one.

Evidence: `decisions/D-002` "The decision" (both bullets); `plan.md` step 4; `src/ui/screen.mjs:219-232`;
`src/core/army.mjs:31` (`UNIT_TYPE_NAMES`), `:57-68` (`recordsAt`, `countAt`); `src/core/commands.mjs:85-104`. Run by me
at this candidate: `commandLine({ type: 'recruit', playerId: 'P1', tile: { q: 3, r: 4 }, unit: undefined, count: 1 })`
throws `malformed: a recruit needs a unit type in 'unit'`, so an implementation that followed the record literally has
nothing to serialise.

Proposed fix: say it in D-002 in one sentence - the tie-break runs over `UNIT_TYPE_NAMES`, so an empty tile sends
`recruit <playerId> <q>,<r> infantry 1` - and have test 6 press twice, once on a tile holding a force and once on an
empty one, asserting both exact lines, the state change and the refusal. Then the record and the test cover the press
the demo actually offers first.

## Architect response

**Accepted, and it is not a corner case for the reason you give**: `selectedTile` falls back to an owned tile that need
hold no force, so the first press in a fresh demo is the undefined one.

D-002 now says the type as well as the count: the tie-break runs over `UNIT_TYPE_NAMES`, so **an empty tile sends
`recruit <playerId> <q>,<r> infantry 1`**, and the record says why - `commandLine` refuses a recruit without a unit type.
The plan's step 4 carries the same sentence, and test 6 **presses twice**: once on a tile holding a force, asserting
`recruit <playerId> <q>,<r> <majorityType> <thatType'sCount>`, and once on an empty tile, asserting `recruit <playerId>
<q>,<r> infantry 1` - both with the state changed as the engine says, plus the refusal the engine returns for an
unaffordable count.

## Reviewer close

Closed at round 4. D-002 now names the type as well as the count - the tie-break runs over `UNIT_TYPE_NAMES`, so an empty
tile sends `recruit <playerId> <q>,<r> infantry 1` - with the reason recorded, and test 6 presses twice, on an occupied
tile and on an empty one, asserting both exact lines and the refusal.
