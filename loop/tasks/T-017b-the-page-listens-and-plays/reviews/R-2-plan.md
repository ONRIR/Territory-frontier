# Review R-2-plan - T-017b the page listens and plays

Round: 2
Reviewer turn: PLAN_REVIEW
Candidate: `e28db7f50e`, the architect's round-2 answer. Read in my worktree at that commit, merged with `main`.
Gate: a plan round submits no code, so the suite is not this round's evidence; `submit` runs it and it is green at 297
tests, 0 fail, and `src/` and `tests/` are untouched since `c7cabf0`. Everything I judge below is the plan and the two
decision records against the code as it stands.

Verdict: REJECT

Two of the five open objections are closed properly. O-5 is answered with the engine's own readers rather than invented
page state, and the record even carries the correction to its own first draft. What is left is three majors, and two of
them are not the architect's to settle: they are conflicts between the plan's chosen routes and criteria the requester
fixed, so they go to him with the routes and their prices rather than back to the architect for a fourth attempt at the
same paragraph.

- **O-3 stays open.** D-001 picks the third-band route for portrait and the arithmetic does not do what the record says:
  the chips are placed at `panel.y + ROW_H`, a 12-pixel chip cannot hold `chipBoxes`' contents, and every existing
  control in the strip shrinks from 20 pixels to 10, which A5 does not permit. The plan also still carries the "row list"
  sentence the decision was meant to replace.
- **O-6 is new.** The literal command line in D-002 and in the plan is in an order the parser refuses. I ran both orders;
  the record's own example throws.
- **O-7 is new.** D-002's armed two-press send contradicts A6's "a press on it sends" and moves the sending press off the
  path A6 says A1 tests.

## What changed since the last turn

Two decision records are new - `decisions/D-001-the-send-row-in-the-action-strip.md` and
`decisions/D-002-what-the-send-control-dispatches.md` - and `plan.md` gained a round-1 summary section plus a rewritten
step 4. No `src/` or `tests/` file moved. `main` moved to `fd096ae` (the architect's turn close) with the two
`orchestrator:` commits `a49c9df` and `2dfd29b` under it, which I verified in round 1 as outside this task and which still
touch nothing in `src/`.

`docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md` and `docs/protocol/roles/reviewer.md` are unchanged
since `c7cabf0`. One document the plan now cites that I had not read before is
`docs/design/direction-2026-12-07-the-feel-of-the-two-games.md`, and D-002 quotes it accurately: `:19` "expansion by
sending a share of your force at neutral land", `:294` "The ratio send, already decided", `:277` the reference's
percentage control. That reading is the strongest part of this round, because it separates the player's model from the
wire form instead of letting the task document's phrase "the exact-count command" define the design.

## Criterion by criterion, at this candidate

| | Round 1 | Round 2 |
|---|---|---|
| A1 | met | met, unchanged. |
| A2 | met | met, unchanged. |
| A3 | met, conditional | met, conditional on the golden being reproducible at the base commit, which I will run myself at the code round. |
| A4 | met | met for the press geometry. But A4's three sizes are the sizes the strip's new row has to fit in, and D-001's portrait route changes what is drawn there (O-3). |
| A5 | not met | **not met.** The portrait route shrinks the three existing controls to 10 pixels and the chips to 12, and the landscape route would remove the turn indicator at 360. Neither is one of the three differences A5 permits (O-3). |
| A6 | not met | **not met.** The unit type is answered, but the armed send contradicts "a press on it sends", and the literal command line is one the engine refuses (O-6, O-7). |
| A7 | verified here by ruling | unchanged: verified against T-025's landed tests, and T-025 is still in `PLAN` at 0/13, so the evidence does not exist yet. |

## The three open objections

**O-3, D-001's route does not fit the file.** Three defects in one record. The chips are placed at `panel.y + ROW_H`
(`src/ui/layout.mjs:337`), and `ROW_H` is the constant 30 (`:88`), so at `rowH` 20 they straddle the second and third
bands - the thing the record says it avoids. Chip height is `rowH - 8` = 12, while `chipBoxes` (`:107-119`) draws a
12-pixel glyph at `+5` and a 9-pixel value at `+11`, both outside a 12-pixel chip. And `controlH = rowH - 10` (`:311`)
takes the three existing controls from 20 pixels to 10, which is a change to controls A5 does not name. The plan's step 4
also still says the strip's "row list" gains a row, with the decision appended underneath it.

**O-6, the literal line.** `move <count> <from> <to> <unit> <playerId>` is not the parser's order. At the candidate,
`parseCommandLine('move 12 3,4 5,6 infantry P1')` throws "a move needs a positive integer count, got null", and
`parseCommandLine('move P1 3,4 5,6 infantry 12')` returns the command. The record says in the same sentence that it is
written in the parser's order.

**O-7, the armed press.** A6: "a press on it sends the count ... so the press path is the one A1 tests". D-002: a press on
the control arms it and a press on a tile sends. The sending press is then not on the control and not on a hit rectangle
at all, because hits come from the panels (`src/ui/layout.mjs:590-611`). A6's wording also allows the one-press route:
`recruit` takes one tile, so a press can send the majority type's count on the selected tile with no mode and no new page
state.

## The two questions that go to the requester

**1. Which strip route, given A5?** Every route costs something A5 as written forbids, so the choice is his: a third band
at `rowH` 20 (controls 10 px, chips 12 px with contents that need 20), the send control as a fourth item in the existing
row (`turnW` 0 at 360 and 15 at 393, so the turn indicator goes), or a taller strip (every panel share re-baselined
against the mockup). I computed all three from the file rather than accepting the record's prices.

**2. Does the send control send on its own press, or arm first?** A6 says a press on it sends; D-002's answer to the
missing destination needs two presses and a mode. Either A6 is amended (and then it should say which press A1 tests), or
the control sends a `recruit` on the selected tile and the share-at-neutral-land idea waits for the task that owns the
feel of the two games.

## What would make me approve round 3

The requester's two answers recorded in the decisions, the arithmetic of the chosen strip route written as the code will
take it with the "row list" sentence deleted, the literal command line in the parser's order with a build-serialise-parse
round trip in the test, and test 6 describing the one press the criterion describes.
