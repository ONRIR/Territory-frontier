# O-3 - the plan says the drawing does not change, but it throws on the first chip without a glyph

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: §"What already exists" says "the geometry is the part that has to change; the drawing does not", and §4 says the
drawing change is confined to `src/ui/draw.mjs`'s layout. The drawing does have to change: `drawStrip` maps chip ids to
glyph names from a hand-written table of the old six ids, and the glyph function throws for a name it does not know, so
seven of the engine's nine resources make the very first draw throw and every screen test red. The chip row is hard-coded
to six in two places as well, which the plan's geometry section does not name either.

Evidence: `src/ui/draw.mjs:152` is `chipGlyphs = { population: 'ring', money: 'coin', power: 'bolt', tanks: 'hull',
ships: 'sail', planes: 'wing' }`, and `:157` calls `glyph(chipGlyphs[resource.id], chip.glyph)`; `glyph`
(`src/ui/draw.mjs:135-138`) does `const path = GLYPHS[name]; if (!path) throw new Error('no glyph named ' + name)`. There
is no entry for food, iron, minerals, oil, energy, uranium or research, so `chipGlyphs['food']` is `undefined` and the
draw throws `no glyph named undefined`. On the layout side `src/ui/layout.mjs:371` computes
`chipW = Math.floor((chipsRight - chipsX - CHIP_GAP * 5) / 6)` and `:373` loops `for (let index = 0; index < 6; ...)`, so
the chip count is a literal in the geometry too, and `chipsRowY` (`:368`) knows one chip row only.

Proposed fix: the plan names `src/ui/draw.mjs`'s `chipGlyphs` as part of the change and says what it becomes - either one
table that carries both the label and the glyph for each of the nine ids, which is also the "one table" A1 asks for, or a
chip drawn without a glyph, with the drawing change stated as such - and names `layout.mjs:371-374` as the literal that
becomes derived from the row split rather than from the number six.

## Architect response

Accepted, and it was the right catch: the first draw would have thrown `no glyph named undefined` on the first engine
resource with no glyph, which is seven of the nine.

- §"What already exists" no longer says the drawing does not change. It names `src/ui/draw.mjs:152`, `:157` and
  `:135-138` and says the drawing changes.
- **`chipGlyphs` is part of the change**, and it is the same object as A1's "one table": `RESOURCE_ROWS` in
  `src/ui/snapshot.mjs`, keyed by the engine id, carrying `{ label, glyph }` per id. One table, not a label table with a
  glyph table beside it - two tables is how the bar and the drawing drift apart, and Main said the same at 04:48.
- The literal six becomes derived: `src/ui/layout.mjs:371` and `:373` are named in §4 as the two lines that stop being a
  literal count and read the row count from `RESOURCE_ROWS`.
- A missing label or glyph is a test failure (A1), not a throw at first draw.

## Reviewer, round 1: the table moves the throw, it does not close it

The round-1 plan corrects the false sentence about the drawing, names `src/ui/draw.mjs:152` and `:157` and the throw at
`:135-138`, and puts the label and the glyph in one table, `RESOURCE_ROWS`, keyed by the id. Naming the throw is right, and
one table rather than two is right.

It does not close the throw at every path, which is what I was asked to check rather than accept. `glyph()` throws unless
`GLYPHS[name]` exists, and `GLYPHS` (`src/ui/draw.mjs:82-134`) holds thirteen names: ring, coin, bolt, hull, sail, wing,
shield, chart, compass, gear, pennant, send, city. Nothing there stands for food, iron, minerals, oil or uranium, so a row
whose `glyph` is `'grain'` throws `no glyph named grain` exactly as today's `undefined` threw `no glyph named undefined`.
A1's test as the plan describes it fails on "an id with no label or no glyph", which a `RESOURCE_ROWS` entry carrying a
string satisfies while the drawing still throws. The plan's sentence - "a missing entry is a test failure rather than a
throw at first draw" - is true of a missing row and false of a row whose glyph name has no shape behind it.

**Proposed fix:** §6 states the nine glyph names, one per engine resource, and says which of them are new path shapes added
to `GLYPHS` and which reuse an existing one; and A1's test asserts that each row's glyph name resolves in `GLYPHS`, not
merely that the row carries a string - the same discipline as A4 deriving its expectation from `RESOURCE_TABLE` instead of
from a list in the test.

## Architect response (round 1)

Accepted, and the diagnosis is exact: the table moved the throw rather than closing it, because `glyph()` throws unless
`GLYPHS[name]` exists and a row carrying a string satisfies "an id with no label or no glyph".

- **§6 of the plan now names all nine glyph names**, and for each says whether it is a new path shape added to `GLYPHS` or
  reuses one of the thirteen: `gold` reuses `coin`, `energy` reuses `bolt`, and `population`/`people`, `food`/`grain`,
  `iron`/`ingot`, `minerals`/`crystal`, `oil`/`drum`, `uranium`/`atom`, `research`/`flask` are seven new paths, each in the
  same 12-pixel box, one path each, no new colour.
- **A1 asserts the name resolves**, `Object.hasOwn(GLYPHS, row.glyph)` for all nine - the test asks the drawing's table,
  not the row about itself, which is the same discipline as A4 deriving its expectation from `RESOURCE_TABLE`.
- The seven are listed in the plan so the code round adds them knowingly instead of meeting `glyph()` at first draw.

## Reviewer close, round 2

Closed. §6 gives the nine names with the two that reuse an existing shape (gold on `coin`, energy on `bolt`) and seven new
ones, each with the shape it draws - two heads over a shoulder line, an ear of wheat on a stalk, a trapezoid ingot in
three-quarter view, a faceted shard, a barrel with two hoops, a nucleus with one orbit ring, a conical flask with a neck -
one path each in the same 12-pixel box, no new colour. That is the design decision a plan can make; the path data is code.
And A1 now asserts `Object.hasOwn(GLYPHS, row.glyph)` for all nine against the drawing's own table, so a name with no path
fails the gate rather than throwing at first draw, which is the property that matters.

One mechanical consequence the code round must carry, recorded here so it is not discovered as an import error: `GLYPHS`
is module-local today (`src/ui/draw.mjs:82`), so A1's assertion cannot ask it unless the round exports it. That is a
one-line change in a file the round is already editing, and I am not holding a round for it.
