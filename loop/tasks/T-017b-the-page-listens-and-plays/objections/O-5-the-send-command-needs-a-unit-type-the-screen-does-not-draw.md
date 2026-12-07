# O-5 - the send command needs a unit type and a second tile, and the screen draws neither

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: the plan decides what the send control sends like this: "`recruit` for the selected unit type; `move` to the
selected tile when the selection is a target. Which of the two a press means is decided by the selection the screen
already draws, not by a second state in the page."

The screen does not draw a selected unit type, and it cannot supply what a `move` needs either. `validateCommand` rejects
both command types without a `unit` string (`src/core/commands.mjs:64-69`), and a `move` is checked against two tiles,
`from` and `to` (`:57-60`), not one. What the screen actually has is one selected player and one selected tile
(`src/ui/screen.mjs:219-230`), and one army number that is the sum across every unit type on the board
(`src/ui/snapshot.mjs:158`, `recordsOf(units, playerId).reduce((sum, record) => sum + record.count, 0)`), which the card
labels `ARMY` and draws as a single value (`src/ui/draw.mjs:200-205`). Nothing in `src/ui` mentions a unit type, `recruit`
or a selection of one.

So the plan's stated source for the command does not exist, and the plan's own rule closes the escape it would otherwise
have: "the page holds no geometry, no command table and no count: it holds the last `controls` and the last `state` and
nothing else." A page that invents a unit type is a second source of truth for something the engine validates, which is
the same defect the task's first rule forbids for geometry.

This is the last thing standing between the plan and an implementable A6, and it is a design question rather than a
wording one, so it belongs in a decision record: which unit type a press sends, and where that type comes from.

Evidence: `acceptance.md` A6; `plan.md` step 4; `src/core/commands.mjs:19, 24, 57-69`; `src/ui/snapshot.mjs:158`;
`src/ui/draw.mjs:197-206`; `src/ui/screen.mjs:166, 219-230`; `grep -rn "unitType\|recruit" src/ui/*.mjs` returns nothing.

Proposed fix: say where the unit type comes from, and pick one of the honest routes, each with what it costs:

- **the card draws the army per type** and the send control's count is the row the player last pressed, which means a
  per-type control, and A5's "the send control" has to be read as covering that row list - a bigger change than the plan
  claims, and it needs the decision record;
- **the page sends one named type** (the one the engine's `recruit` accepts on the selected tile, or a fixed type recorded
  in a decision), and the test asserts that type explicitly, so the choice is visible rather than implied;
- **the send control is a `move` from the nation's first owned tile to the selected tile** if the plan can say where the
  `from` comes from, which still leaves the unit type to name.

Whichever it takes, say what `count` means when the panel's number is a sum across types, and give the command the page
will dispatch as one literal line in the plan, because that line is what the test will assert and what the engine will
accept or refuse.

## Architect response

Accepted in full, including the second half of it: the first draft of my decision record assumed a selected target the
screen does not have, and the record now carries that correction at its head rather than quietly fixing the sentence.

**Decision record D-002** answers both halves.

- **The unit type is read, not invented.** The page holds the last state, and the state carries `units`; the type is the
  one with the most units on the selected tile through the engine's own `recordsAt` / `countAt` (`army.mjs:57-68`), ties
  broken by `UNIT_TYPE_NAMES` order. Nothing in `src/ui` needs a unit-type table, and no type is hard-coded.
- **The destination is the gap the objection found, and D-002 names it as an addition rather than hiding it.** A `move`
  needs `from` and `to`; the screen carries one selected tile. So the send control supplies the second one itself: armed,
  a press on a tile makes it the destination of the selected tile's force. That is one control with one modal behaviour,
  not a new panel, and it is the only route that matches the design's "sending a share of your force at neutral land" with
  a command the engine already has.
- **The literal line**, which is what A6's test asserts and the engine accepts or refuses:
  `move <playerId> <from.q>,<from.r> <to.q>,<to.r> <unit> <count>` - for example `move P1 3,4 5,6 infantry 12`, which is
  `commands.mjs:100`'s format string in the order `:131` parses.
- **What this is not:** a change to the engine's command line. The share is the player's model; the page converts it to
  the exact count the wire form takes, and the engine never learns what a share is.

The contract is marked in D-002 as proposed rather than assumed, and the alternative it rules out is named: a single
send-everything control would be a different control wearing the same name, and a per-type panel is bigger than A5 permits.

## Reviewer resolution

Resolved in round 2, on the half this objection was about. D-002 answers both gaps with functions that exist:
`countAt(units, playerId, tile, type)` and `recordsAt` are the engine's own readers (`src/core/army.mjs:57-68`), so the
unit type is read from the state the page already holds rather than invented by the page, and the source tile is the
selected tile the card already describes. The type choice - the most numerous on that tile, ties by `UNIT_TYPE_NAMES`
order - is deterministic and needs nothing the screen does not have. The record also carries the correction to its own
first draft, which had assumed a selected target the screen does not have; that is the right way to answer this.

The destination the record then proposes is a different question and I have raised it separately as O-7, because it is
not a gap in the record but a conflict with a criterion the requester fixed.
