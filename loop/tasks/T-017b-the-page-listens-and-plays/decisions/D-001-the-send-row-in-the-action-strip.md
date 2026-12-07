# D-001 - Where the send control's rectangle comes from, and what it costs the layout

Target: O-3. Round 2, architect.

**Status: OPEN. This record does not choose between the three routes.** The reviewer's round-2 arithmetic (R-2) shows the
route proposed below does not fit the file as written, and the choice is the requester's, not the architect's: every
route costs something A5 as written forbids. The three routes are priced from the file below, with the reviewer's numbers
rather than mine.

## What the reviewer measured, and what the plan had wrong

The plan said one `CONTROL_LIST` entry draws the control. It does not: `controlsFor` (`src/ui/screen.mjs:141-149`)
builds a control only for an id that already appears in `hud.hits` and skips the rest. And the strip is not a row list
that grows freely: **`rows` is a number - 1 in landscape, 2 in portrait - and in portrait the strip's height is
`ROW_H * 2`, not a share of the screen.** So a third row in portrait either grows the strip and takes height from the
rail, the card and the map, or it shares the existing 60 and `rowH` drops to 20 with the chips left straddling rows.

## The three routes, priced from the file (the reviewer's numbers, R-2)

The reviewer computed all three from `src/ui/layout.mjs` rather than accepting this record's prices. Recorded here as he
computed them, not as this record put them:

1. **A third band in portrait at `rowH` 20.** `controlH = rowH - 10` (`:311`), so the three existing controls shrink from
   20 pixels to **10**; chip height is `rowH - 8` = **12**, while `chipBoxes` (`:107-119`) draws a 12-pixel glyph at `+5`
   and a 9-pixel value at `+11`, both outside a 12-pixel chip; and the chips are placed at `panel.y + ROW_H` (`:337`) with
   `ROW_H` the constant 30 (`:88`), so at `rowH` 20 they straddle the second and third bands - the thing this record
   claimed the route avoided. A5 does not permit the controls to shrink.
2. **The send control as a fourth item in the existing row.** The row's widths run out: `turnW` is **0 at 360** and **15
   at 393**, so the turn indicator goes at 360. A5 does not name that as one of its permitted differences.
3. **A taller strip.** Every panel share is re-baselined against the mockup, which is the cost this record's "why this
   one" section was written to avoid.

**None of the three is chosen here.** Route 1 is what the rest of this record describes; it is written up because it was
the architect's proposal, not because it holds.

## The decision

**This section is the route the architect proposed, and it is not adopted.** The reviewer's arithmetic above is why: at
`rowH` 20 the chips and the existing controls do not fit the file as it stands. It is kept because the requester's answer
will be recorded against these three routes, and this is the one the plan was written around.

**The strip's height does not change at any size, and the send control is drawn inside it.** (Proposed, not adopted.)

- **Landscape (844x390, one row)**: the send control is **one more item in the single row**. The row splits its width
  across one more item, so each item is narrower by one item's share; the strip's height and its share of the screen do
  not change.
- **Portrait (393x852 and 360x800, `ROW_H * 2`)**: the send control is the **third row**, and the strip keeps its height
  by setting `rowH` to **20** so three rows fit inside the same 60. The chips do not straddle rows: every row is a
  `rowH`-tall band, and the third band is the send control's.

## Why this one, and what it rules out

The alternative - growing the strip by a row in portrait - takes height from the rail, the card and the map, which moves
the **panel shares** that `hud-layout.test.mjs` A1/A2 prove against the mockup. Those assertions are the reason the page
looks like the design; buying a control with them is the wrong trade. Dropping `rowH` to 20 costs density in portrait and
nothing else, and density is what the render check in A9 judges.

## Re-baselines this decision names

- `tests/unit/hud-layout.test.mjs`: the portrait row-height and row-count assertions are **updated to say they now count
  three rows at `rowH` 20**, and the share assertions (A1/A2) are unchanged because the strip's share is unchanged.
- The portrait renders at 393x852 and 360x800 are re-taken and inspected by eye, per A9, because 20 px rows are the one
  thing this decision could make unreadable.
- The landscape renders are re-taken because the row's items are narrower by one item's share.

## What this decision does not do

It does not move the strip, change its share, change any other panel, or touch the palette. It adds one band in portrait
and one item in landscape, and nothing else.
