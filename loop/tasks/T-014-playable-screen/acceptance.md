# T-014 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## A control that builds

- [x] **A1** With enough money and a selected tile, the build command builds the building, and the
      card draws the building's name as a text element with that content. Without enough money the
      command is refused, nothing is placed, and the drawn screen is unchanged apart from the turn
      the step advances.

## A control that steps

- [x] **A2** The next-turn command advances the tick by exactly one; the strip's turn text changes to
      the new number and the treasury text changes by the income, both read from the drawn text rather
      than from the layout.

## No placeholders on the screen

- [x] **A3** No field the snapshot marks PLACEHOLDER remains, and every number drawn on the card and
      the strip traces to a value in the state the screen was given - asserted by comparing the drawn
      text with the state, not by reading the snapshot's own table.

## Arrangement and contents

- [x] **A4** At 390x844 and 844x390 every box of every panel is inside its own panel, no two panels
      intersect, and every drawn string is a text element carrying that content.

## The page

- [x] **A5** `demo/index.html` is the build's own output, carries no script and no remote reference,
      and draws the same bytes the test draws.

## An ending the record can show

- [x] **A6** a match not decided within the step limit ends as a draw, the record names no winner, and
      the screen shows it as a draw.
