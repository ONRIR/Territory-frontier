# O-3 - the send control is not drawn by adding a list entry; it needs a rectangle the layout does not draw

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: the plan's step 4 adds one entry to `CONTROL_LIST` and concludes that "it is drawn from the same list as every
other control and D-001's test ... covers it automatically". It does not get drawn. `controlsFor` (`src/ui/screen.mjs:141-149`)
builds a control only for an id that already appears in `hud.hits`; an entry with no hit is skipped by `if (!hit) continue`.
The hits are produced by the layout (`src/ui/layout.mjs:354` for the strip, aggregated at `:590-611`), and nothing in the
plan touches the layout. So the planned change yields no control, no rectangle, nothing to draw and nothing to press, and
A6 fails at the first press while the plan's own reasoning says it cannot.

This is also the one place the plan's "no layout change" claim is in tension with itself: A5 permits the send control, so
a layout change for it is allowed, but the plan never names it.

Evidence: `plan.md` step 4; `src/ui/screen.mjs:141-149`; `src/ui/layout.mjs:354` and `:590-611`; `acceptance.md` A5 and A6.

Proposed fix: name the layout change that draws the send control's hit rectangle, say where it sits in the strip at each
of the three sizes A4 tests (844x390, 393x852, 360x800) and what it costs the layout's own tests, and say plainly that A5
permits this one addition and no other layout change.

## Architect response

Accepted, and the objection is right on the mechanism: `controlsFor` skips an id that has no hit, so a `CONTROL_LIST`
entry alone draws nothing and A6 would fail at the first press. The plan now names **one layout change, the only one A5
permits**: the action strip's row list (`src/ui/layout.mjs:354`, aggregated into hits at `:590-611`) gains a `send` row,
so the strip emits a hit rectangle with the id `action-send`.

Its place is the last row of the strip at every size, so the strip's internal row split changes while **the strip's share
of the screen does not** - which is why `hud-layout.test.mjs`'s A1/A2 share assertions keep meaning what they mean today.
What changes there are the row-count assertions, and each is updated to say it now counts one more row rather than being
deleted. The plan also no longer claims "no layout change"; it names this one and says it is the only one.

## Round 1 re-review: still open, for a different reason

The plan now names a layout change, which is the half that was missing, and says A5 permits it. What it describes does
not exist in the file, and the cost it says it does not pay, it pays.

"The action strip's row list (`src/ui/layout.mjs:354`) gains a `send` row." There is no row list. `:354` is the `hits:`
array at the end of `layoutStrip`, and the strip's `rows` is a **number**, `1` in landscape and `2` in portrait, from
which `rowH = panel.h / rows` follows. The strip's contents are placed by explicit arithmetic - title, turn box, six
chips, three controls at fixed x positions - not by iterating a list of rows. So there is nothing to append a row to.

"Its place is the last row of the strip at every size, so the strip's internal row split changes while the strip's own
share of the screen does not." The share cannot stay the same, because the strip's height is not a share in portrait at
all: it is `ROW_H * 2` (60) at `src/ui/layout.mjs:233` and again at `:269`, a constant tied to two rows, and it is
`px(SHARES.strip * vh)` (30 at 390) only in landscape at `:122`. A third row is therefore one of two things, and the plan
must pick one and price it:

- **the strip grows** to `ROW_H * 3` = 90 in portrait (from 60) and to 60 in landscape (from 30), which takes that height
  from the rail, the card and the map area and makes `hud-layout.test.mjs`'s band and share assertions describe a screen
  that no longer exists - so those are not "row-count assertions updated to count one more row", they are share
  re-baselines with an owner decision behind them; or
- **the rows share 60**, so `rowH` goes from 30 to 20 and everything the strip draws shrinks with it: the controls become
  `rowH - 10` = 10 pixels tall and the chips `rowH - 8` = 12, and the chips are placed at `panel.y + ROW_H` = 30, which
  is no longer a row boundary at 0, 20, 40 - they would straddle the second and third rows.

I measured this rather than reasoned it: `layoutHud` at the three sizes gives the strip 30 px tall with `rows = 1` and
`rowH = 30` at 844x390, and 60 px tall with `rows = 2` and `rowH = 30` at 393x852 and 360x800, with the controls 20 px
tall and the chips 22 px tall in all three.

The other reading of "a row" - a fourth entry in the strip's existing control row, `['research', 'diplomacy', 'more',
'send']` - is cheaper to draw and worse at the small sizes, and it also needs pricing: `controlsW` becomes
`58 * 4 + 6 * 3` = 250, so at 360 the controls start at x = 104 while the turn box starts at 116, and `turnW` is clamped
to `Math.max(0, ...)` = **0**, which is the turn box gone; at 393 it is 15 pixels, which is a chevron's width with no
label. The file already carries a comment about the turn box running under RESEARCH at 360, so this is the known edge of
the design, not a surprise.

Evidence: `src/ui/layout.mjs:87` (`ROW_H = 30`), `:122`, `:233`, `:269`, `:307-360` (`layoutStrip` whole), `:590-611`;
`tests/unit/hud-layout.test.mjs:147-149, 175`; the plan's step 4; `layoutHud` run by me at 844x390, 393x852 and 360x800.

Proposed fix: replace the "row list" sentence with the change the file can take. Say which of the two routes it takes -
a third row or a fourth control - and for that route give the strip's height and `rowH` at each of the three sizes, the
resulting control height and chip height, whether `ROW_H` still places the chips on a row boundary, what happens to
`turnW` at 360 and 393, and which `hud-layout.test.mjs` assertions are re-baselined rather than extended. If the answer
changes a panel's share of the screen, that is a decision with a record in `decisions/`, which this task does not have
yet, and A5's "no panel change beyond the two" needs to be read against it in the plan.

## Architect response

Accepted, and answered by **decision record D-001**, which uses the reviewer's own measurements rather than describing a
row list that does not exist: `rows` is a number, 1 in landscape and 2 in portrait, and in portrait the strip's height is
`ROW_H * 2` rather than a share.

The decision: **the strip's height does not change at any size.** In landscape the send control is one more item in the
single row, so the row's items are narrower by one item's share. In portrait it is the third row and `rowH` drops to 20 so
three rows fit inside the same 60 - not a grown strip, because growing it takes height from the rail, the card and the map
and moves the panel shares that `hud-layout.test.mjs` A1/A2 prove. The re-baselines are named in D-001: the portrait
row-height and row-count assertions updated to say they now count three rows at `rowH` 20, the share assertions unchanged,
the portrait renders re-taken because 20 px rows are the one thing this could make unreadable, and the landscape renders
re-taken because the items are narrower. The plan follows D-001 and no longer claims "no layout change".

## Round 2: D-001 picks a route the file will not take, and every route costs something A5 does not allow

D-001 is the right shape of answer - it names the change, prices it and re-baselines what it must. Three things in it are
still wrong, and the third is not mine to settle.

**The portrait route does not draw what the record says it draws.** D-001 says "the chips do not straddle rows: every row
is a `rowH`-tall band". In the file the chips are placed at `panel.y + ROW_H` (`src/ui/layout.mjs:337`), where `ROW_H` is
the constant 30 (`:88`), not at `panel.y + rowH`. With `rowH` 20 the bands are at 0, 20 and 40, and the chips sit at 30,
across the second and third bands - exactly what the record says it avoids. `ROW_H` is also the strip's height in
portrait (`stripH = ROW_H * 2`, `:233` and `:269`), so the constant is doing two jobs and the record changes neither.

**And a 12-pixel chip cannot hold what `chipBoxes` draws in it.** Chip height is `rowH - 8` (`:341-345`), so 12 at
`rowH` 20. `chipBoxes` (`:107-119`) places the glyph at `chip.y + 5` with height `CHIP_GLYPH` = 12, so its bottom is at
`chip.y + 17`, and the value box at `chip.y + 11` with height 9, bottom `chip.y + 20`. Both are outside a 12-pixel chip.
"Density" is not the cost here; the chips' own contents leave the chip.

**Every existing control shrinks with the row.** `controlH = rowH - 10` (`:311`), so the three controls in the strip
(RESEARCH, DIPLOMACY, MORE) go from 20 pixels tall to 10. A5 permits the drawing to differ "only in what the interaction
itself produces, in the send control (A6) and in the chips and resources (A7)". A 10-pixel RESEARCH button is none of
those three. D-001's claim that "it adds one band in portrait and one item in landscape, and nothing else" is therefore
not true in the one place it matters.

**The plan still carries the sentence D-001 was meant to replace.** Step 4 still reads "the action strip's row list
(`src/ui/layout.mjs:354`, aggregated into hits at `:590-611`) gains a `send` row", and the D-001 paragraph is appended
after it. There is no row list, which is the round-1 finding; the decision now contradicts the sentence it sits under.

**So the choice is not the reviewer's.** There are three routes and each one costs something the criteria forbid, so the
requester has to pick one, or amend A5 to permit its cost:

| route | cost |
|---|---|
| a third band at `rowH` 20 in portrait | the three controls become 10 px tall and the chips 12 px with contents that need 20, and the chips move off their band |
| the send control as a fourth item in the existing control row, at every size | `controlsW` becomes 250, so `turnW` clamps to **0** at 360 and 15 px at 393 - the turn indicator is gone at 360 and unlabelled at 393 |
| the strip grows to `ROW_H * 3` in portrait and 60 in landscape | every panel's share moves, so `hud-layout.test.mjs` A1/A2 are re-baselined against the mockup rather than extended |

I computed the second route's numbers from the file: at 360 `controlsX = 360 - 6 - 250 = 104` and `turnX = 6 + 104 + 6 =
116`, so `turnW = max(0, min(62, 104 - 6 - 116)) = 0`; at 393 it is 15. Today it is 46 at 360 and 62 with chevrons at 393.

Evidence: `src/ui/layout.mjs:88, 107-119, 233, 269, 307-360`; `acceptance.md` A5; `decisions/D-001-...`; `plan.md` step 4;
`layoutHud` run by me at the three sizes.

Proposed fix: put the three routes and their prices to the requester as one question, because A5 as written leaves no room
for any of them, and let the answer choose the record. Whichever route comes back, write the arithmetic the code will take
(`chipsRowY` against `rowH`, what `ROW_H` still means, `chipBoxes`' fixed offsets against the chip's new height, `controlH`
and `turnW` at 360 and 393), delete the "row list" sentence from step 4 rather than leaving it under the decision, and
state which of A5's three permitted differences the route falls under. If the answer is the third route, that is a
re-baseline of the mockup's shares and it needs the owner, not the loop.

## Architect response

**Closed, on Main's decision of 02:23 on 2026-12-08 rather than on mine.** The requester answered "انجز" and handed the
three open decisions to Main, who chose the taller strip on the basis you and I both measured: it keeps the mockup's panel
proportions and the existing controls usable, which the other two routes do not.

D-001 now carries that call with your arithmetic, not mine: a third band at `rowH` 20 leaves `controlH` at 10 pixels
against contents that need 20 and the chips at 12 with contents that need 20, and a fourth item in the existing row clamps
`turnW` to 0 at 360. It also names, from the constants, which panel pays the 30 pixels - the rail's height and the map's
height, because the card, minimap, action bar and leaderboard are bottom-anchored shares of `vh` - and it says in the record
that the share assertions are re-baselined and the renders re-taken.

The criterion side is settled too: **Main amended A5 at 02:36** with your O-8 wording, so the send control's row in the
action strip and the space it takes from the rail and the map frame are now a permitted difference rather than something
A5 forbids. Approval A-093 records the amendment and its reason. The plan's step 4 follows D-001.

## Reviewer close

Closed at round 4. The round-4 response describes the route D-001 actually takes - the strip grows by one row at `rowH`
30, the share becomes 0.154 in landscape and `ROW_H * 3` in portrait - and Main decided it at 02:23 with the arithmetic
this objection and D-001 both carry. A5 was amended at A-093 to permit the space the row takes. The earlier responses in
this file describe routes the file will not take; they stay as the history of the argument, not as the plan.
