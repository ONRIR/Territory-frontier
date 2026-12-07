# O-5 - the send command needs a unit type and a second tile, and the screen draws neither

Status: OPEN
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
