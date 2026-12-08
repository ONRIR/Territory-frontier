# D-002 - What the send control dispatches, and what the design does and does not define

Target: O-5 and O-7. Round 3, architect, recording **Main's decision** - not the requester's, and not mine.

## Why this record is Main's to make

Two documents disagreed and both were the requester's: A6 says "a press on it sends ... so the press path is the one A1
tests", and the design document says expansion happens "by sending a share of your force at neutral land"
(`docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:19`). At 02:23 on 2026-12-08 the requester answered
"انجز" and handed the decisions to Main, who ruled: **one press sends, no arming step**, and the count is whatever the
design describes, or the whole force on the selected tile when it does not say. This record is that decision.

## What the engine can and cannot express

- **`expand`** takes `{ playerId, tile }` and charges gold (`src/core/expansion.mjs:44-70`). It moves no force and takes
  no count, so it cannot carry a share at all, and `action-expand` already exists as its own control
  (`src/ui/screen.mjs:127-131`).
- **`move`** takes `{ playerId, from, to, unit, count }` and is checked against **two** tiles (`commands.mjs:57-60`). The
  screen carries one selected tile (`screen.mjs:219-232`), so a `move` needs a destination the page does not have, and a
  destination invented in the page would be a second source of truth for something the engine validates.
- **`recruit`** takes `{ playerId, tile, unit, count }` (`commands.mjs:19,24`): one tile, an exact count, a command the
  engine already applies and already refuses correctly.

**So the share-at-neutral-land model has no engine expression today.** That is a fact about the engine, not about this
task: expansion moves money and claims land, and no command moves a share of a stack except `move`, which needs a
destination. The model waits for the task that owns the feel of the two games, and this task does not pretend to build it.

## The decision

**One press on the send control dispatches a `recruit` on the selected tile. No mode, no second press, no new page state.**

- **Which troops**: the type with the **most units on the selected tile**, read from the state the page already holds
  through the engine's own `recordsAt` / `countAt` (`src/core/army.mjs:57-68`), ties broken by `UNIT_TYPE_NAMES` order. No
  unit-type table in `src/ui`, and no type hard-coded.
- **How many**: the **whole force of that type on the tile** - the design states no ratio for our game (the reference's
  30/20/9.4/0% control is the reference, `:277`), and Main's call is that a share of 100% is what a player means by
  sending a position. On an empty tile the count is **1**, because `recruit` refuses a count below one and a press that
  sends nothing is not a press that sends, **and the tie-break runs over `UNIT_TYPE_NAMES`, so an empty tile sends
  `recruit <playerId> <q>,<r> infantry 1`** - the record says the type as well as the count, because `commandLine`
  refuses a recruit without one and the demo's default selected tile is an owned tile that need hold no force (O-9).
- **The literal command line**, which is what A6's test asserts and the engine accepts:
  `recruit <playerId> <tile.q>,<tile.r> <unit> <count>` - for example `recruit P1 3,4 infantry 12`. That is
  `commands.mjs:98`'s format string, and `parseCommandLine` reads it in that order at `:128-129` (`parts[2]` the tile,
  `parts[3]` the unit, `parts[4]` the count). Run at this candidate, the round trip holds:
  `commandLine({ type: 'recruit', playerId: 'P1', tile: { q: 3, r: 4 }, unit: 'infantry', count: 12 })` gives
  `recruit P1 3,4 infantry 12`, and `parseCommandLine` of that gives the same command back, equal: true. The test builds
  the command, serialises it, parses it back and compares the two, so the record and the engine cannot drift apart.
- **The refusal is shown, not hidden**: the press can be refused (the count can cost more gold than the nation holds), and
  the page draws the refusal the engine returns. A press that sends an unaffordable count is a refusal the player sees,
  which is the behaviour the rest of the action bar already has.

## The assumption recorded for the requester to overrule

**100% of the strongest stack, raised on the same tile, is the closest thing the engine has to "send the whole force on
the selected tile".** It is a `recruit`, so it raises units rather than moving them, and it spends gold. If the requester
wants a real share moved at neutral land, the engine needs a command that takes a share and a destination, and that is a
task of its own. Recorded here so the assumption is visible rather than buried in a plan sentence.

## The route this rules out

**Arm, then press a tile to set the destination.** It matches the design's model and uses `move`, which the engine already
has, and it is rejected because A6 says a press on the control sends and the spec describes no arming step anywhere. The
reviewer's O-7 raised the same conflict from the other side: under the armed route the sending press is not on the control
and not on a hit rectangle at all, because the hits come from the panels (`src/ui/layout.mjs:590-611`).

**A single "send everything" control with no count** is also ruled out: A6 requires the exact count the engine takes, and
a control that sends without a count is a different control wearing the same name.
