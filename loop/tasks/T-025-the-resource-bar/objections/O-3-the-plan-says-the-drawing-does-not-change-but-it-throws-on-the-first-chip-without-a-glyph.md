# O-3 - the plan says the drawing does not change, but it throws on the first chip without a glyph

Status: OPEN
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
