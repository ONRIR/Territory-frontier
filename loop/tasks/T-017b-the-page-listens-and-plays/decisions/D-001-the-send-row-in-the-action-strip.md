# D-001 - Where the send control's rectangle comes from, and what it costs the layout

Target: O-3. Round 3, architect, recording **Main's decision** - not the requester's, and not mine.

## Why this record is Main's to make

The three routes below each cost something A5 as written forbids, so the choice sat with the requester. He answered at
02:23 on 2026-12-08 with "انجز" - get it done, stop asking - and handed the three open decisions to Main, who decided them
on the basis he stated: take the option that keeps the mockup's panel proportions and the existing controls usable, and
do not invent page behaviour the spec does not describe. This record is that decision. If the requester overrules it,
only this record and the plan's step 4 move.

## The three routes, priced from the file

The reviewer computed all three from `src/ui/layout.mjs` rather than accepting this record's earlier prices. His numbers,
kept as he computed them:

1. **A third band at `rowH` 20.** `controlH = rowH - 10` (`:311`), so the three existing controls shrink from 20 pixels to
   **10**; chip height is `rowH - 8` = **12**, while `chipBoxes` (`:107-119`) draws a 12-pixel glyph at `+5` and a 9-pixel
   value at `+11`, both outside a 12-pixel chip; and the chips are placed at `panel.y + ROW_H` (`:337`) with `ROW_H` the
   constant 30 (`:88`), so at `rowH` 20 they straddle the second and third bands. **Rejected: the existing controls and
   the chips stop being usable, which is the first thing Main's basis rules out.**
2. **The send control as a fourth item in the existing row.** The row's widths run out: `turnW` is **0 at 360** and **15 at
   393**, so the turn indicator goes at 360. **Rejected: the turn counter and the end-turn control stay in the page until
   the visual stage, and A5 does not name their removal as one of its three permitted differences.**
3. **A taller strip.** Every existing control and chip keeps the size it has today. **Chosen.**

## The decision

**The strip grows by exactly one row, at `rowH` 30 in every band, and the send control gets that row to itself.**

- **`rowH` stays 30** in both orientations, so nothing that exists today shrinks: `controlH = rowH - 10` stays **20** for
  research, diplomacy and more, and the chips keep `rowH - 8` = **22**, which is the height `chipBoxes` needs (a 12-pixel
  glyph at `+5` and a 9-pixel value at `+11` bottom out at 20).
- **Portrait**: the strip's height goes from `ROW_H * 2` = **60** to `ROW_H * 3` = **90** (`:233`, `:269`), `rows` becomes
  3, and the third band is the send control's - full width between the panel's padding, so it can carry a label and the
  count it will send.
- **Landscape**: the strip is a share today, `px(SHARES.strip * vh)` with `strip = 0.077` (`:43`, `:122`), which is 30
  pixels at 390. Two rows at `rowH` 30 need 60, so the share becomes **0.154**, and the send control takes the second
  band. One row in landscape becomes two, at the same row height as today.
- **The cost, stated plainly**: the panels below lose 30 pixels in each orientation - the rail, the card, the leaderboard
  and the map - so the strip's share assertion is re-baselined from 0.077 to 0.154 in landscape and the portrait
  arrangement is re-baselined from 60 to 90. That is a note against the mockup in the design document, which is what
  Main's basis accepts as the price, and not a screen where a control cannot be read.

## Which panel pays the 30 pixels, from the constants

Arithmetic from `src/ui/layout.mjs`, not a render - the render check is A9's, and this is what it will be checked against.
Both arrangements anchor the card, the minimap and the action bar to the bottom of the screen and place the strip at the
top, so a taller strip moves the panels below it down and leaves their own heights alone: the card, the action bar and the
minimap are shares of `vh` (`portraitPanels`, `:230-244`), and the leaderboard's height is a share of `vh` too. What
absorbs the 30 pixels is therefore the two things that are laid out as *the space between* the strip and those panels:
**the rail's height** (`rail: box(0, stripH + GAP, ..., card.y - GAP - (stripH + GAP))`, `:250`) and **the map's height**,
which is measured from `panelsBottom` to the minimap. At 393x852 the rail is 488 pixels tall with the strip at 60 and 458
with it at 90; at 844x390 the same subtraction applies. No width changes anywhere, so the rail's 28-pixel width minimum
and the leaderboard's 128 are untouched, and the map keeps the fitted rectangle's own shape at the cost of 30 pixels of
height.

## Re-baselines this decision names

- `tests/unit/hud-layout.test.mjs`: the strip-share assertions (A1/A2) are **updated to the new share** - 0.154 in
  landscape, `ROW_H * 3` in portrait - and the row-count assertion to three rows in portrait and two in landscape. The
  assertions that prove every panel keeps its minimum are **not** relaxed: if 30 pixels cannot come from somewhere without
  breaking a minimum, that is a finding for the reviewer and not something to paper over.
- The renders at 844x390, 393x852 and 360x800 are re-taken and inspected by eye, per A9, because every panel below the
  strip is 30 pixels shorter than the mockup says.
- The goldens in step 3 are re-taken for the same reason, with the send control's elements excluded by id as they already
  are.

## What this decision does not do

It does not move the turn counter, the end-turn control or any time control out of the page. It does not change a chip's
contents, a control's label or the action bar. It does not touch `src/core` or the engine's rules, and it does not make
the map smaller than the fitted rectangle allows without saying so in the render check.
