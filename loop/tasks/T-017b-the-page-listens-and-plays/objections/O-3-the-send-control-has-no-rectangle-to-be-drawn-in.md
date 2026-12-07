# O-3 - the send control is not drawn by adding a list entry; it needs a rectangle the layout does not draw

Status: OPEN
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
