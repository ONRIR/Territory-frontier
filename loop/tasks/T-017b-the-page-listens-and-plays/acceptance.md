# T-017b acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.
Every box needs at least one test that would fail without the work.

## A press does what the rectangle says

- [x] **A1** A press inside a hit rectangle dispatches the command that rectangle already carries: the page reads
      the rectangle's id, finds the matching entry in the screen's own `controls`, applies its command through
      `step`, and redraws from the new state. Asserted by pressing at the rectangle's centre, and the test fails
      when the handler is removed.

## The three controls that make it a game

- [ ] **A2** End turn, build and expand each work from a press: the turn advances and the drawn state changes, a
      build lands on the selected tile, an expand takes the tile, and a command the rules refuse leaves the drawing
      unchanged apart from the turn the step advances and reports the refusal.

## One switch, and nothing else moves

- [x] **A3** A single switch disables the wiring. With it on and off the page draws the same bytes at the same state
      and viewport, and the drawing differs from the one at this task's base commit only in the send control and in the
      strip row it occupies - the strip's height, the rail's height, the rail's and the leaderboard's y and the map
      frame - which the test asserts as an exact, named diff and fails on anything else.

## The press geometry is the drawn geometry

- [x] **A4** At each of the three sizes - 844x390, 393x852, 360x800 - a press at a hit rectangle's centre hits that
      control and no other.

## No palette, no layout

- [x] **A5** No colour, palette, panel, layout or control changes beyond the two the owner ruled in at 20:31 on
      2026-12-07: `PLAYER_COLORS` and the background are untouched, and the drawing at a given state differs from
      today's only in what the interaction itself produces, in the send control (A6), in the chips and
      resources (A7), and in the send control's row in the action strip and the space it takes from the rail and
      the map frame.

## The send control, on the main screen

- [ ] **A6** One control on the main screen dispatches the exact-count command: a press on it sends the count the
      engine's `recruit` or `move` takes, the state changes as the engine says it does, and a refused send leaves
      the drawing unchanged apart from the turn the step advances and the refusal it reports. It is drawn from the
      same `controls` list as every other control, so the press path is the one A1 tests, and the test fails when
      the control is removed.

## The chips tell the truth

- [ ] **A7** `SHIPS` and `PLANES` no longer draw a number for a force the game cannot build - dropped, or drawn
      with the label that says they are planned - and the resources the settlement actually charges are shown
      with the numbers the engine reports. A test asserts the chips carry no unit type the engine cannot recruit
      and that every charged resource appears.
