# D-001 - The bar's rows, the glyph on the row, and what the taller strip costs at 360x800

Status: taken by the architect in the code round, for the reviewer to check against the plan and Main's rulings.

## The three decisions the plan already carries, as built

1. **The rows come from the engine.** `RESOURCE_ROWS` is `RESOURCES.map(...)` with the label and the glyph per row;
   `resourceRowsFor` calls the acceptance table's expressions - `stocksOf` for every value, `nationIncome(...).income.gold`
   for gold, `nationIncome(...).income.food` while `Object.hasOwn(UPKEEP, 'food')` holds and `nationYield(...).yield.food`
   after, `nationYield` for the other six - and gives the one stock no delta. The invented totals are deleted: no floor of
   a population, no mountain count, no coastal count, no `resource` arithmetic in the bar.
2. **The glyph travels on the row (A-103).** `drawStrip` reads `resource.glyph`; there is no lookup by id in the strip.
   `GLYPHS` is exported and holds the seven new shapes beside the thirteen that were there.
3. **The layout lays out the row set it is given (A-102 point 2).** `layoutHud({ ..., resources })` passes the rows to
   `layoutStrip`, which distributes them across the chip rows the geometry has - the strip's rows less the send control's
   row and, in portrait, less the title/turn row. `layout.mjs` does not import `RESOURCE_ROWS`; the shipped call site in
   `screen.mjs` passes `snapshot.resources`, and a test that wants the shipped bar passes its own rows.

## The finding the plan's numbers did not cover

The plan's geometry was checked at 844x390 and 393x852. The layout test also lays the hud out at **360x800**, which is the
owner's own device, and there the taller strip costs the rail more than the plan accounted for: at four portrait rows the
strip is 120 pixels, and the rail's own five rows no longer have room for a glyph above its label - the layout's A4 check
reports two rail boxes overlapping, a glyph at `{x: 10, y: 137, w: 8, h: 8}` and the label at
`{x: 3, y: 143, w: 22, h: 10}`, which is the same pixels.

This is a real crowding defect, not an assertion to update: the taller strip is the plan's own change and it is the cause.
It is being fixed inside this round, in the rail's row layout, by deriving the glyph and label offsets from the row height
the rail actually gets, so a short rail draws a smaller glyph above its label instead of two boxes in one place. If the
rail cannot hold five rows at 360x800 even then, that is a question for Main - five rail rows against a four-row strip is
a trade-off about the design, not about this task's arithmetic - and it will be reported rather than settled here.

## What this decision does not do

It does not touch an acceptance criterion, it does not re-baseline anything the reviewer owns, and it does not change the
palette or the visual design.
