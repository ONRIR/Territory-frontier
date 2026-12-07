# Plan - T-003 screen HUD (round 0)

## What changed since the previous round

This is T-003's first round. Reading the files at HEAD before writing this, as the standing order
requires, four things had changed since the task was registered at `f38bb0c`:

- `loop/tasks/T-003-screen-hud/task.md` and `acceptance.md` gained in-scope item 0 and criteria
  A9, A10 and A11 at `7722d57` - the strip's title, its turn indicator and the three top-bar
  controls - and the nation card is now stated to be text and glyphs only.
- T-002 closed at `c51628c` with the map renderer this task draws around: `layout`, `camera`,
  `palette`, `scene`, `svg`, and a generated `demo/index.html`. Nothing in `src/render/` is mine
  to change now.
- `docs/protocol/ai-to-ai-loop-spec.md` gained the memory rule in section 4 and the owner's
  order in section 7 (`745b5b1`); `docs/protocol/implementation.md` gained 6a and the table row
  that maps that rule to what enforces it.
- `loop/config.json` now puts the loop spec inside my write scope, so a protocol edit is a normal
  submit from here.

One wording in `task.md` needs a stated reading, because it is now inaccurate on its face: the
rules say "no build step", and the page has been a build artifact since T-002's D-006. In this
plan "no build step" means no install step, no bundler and no dependency - `demo/build.mjs` is a
plain node script that inlines the modules, and A8 requires the page to be byte-identical to what
it produces. Nothing in this task changes that arrangement.

## Understanding

T-002 draws a map. This task puts the interface the owner showed around it, at 844x390, in the
proportions of his mockup, drawn entirely by our own code: a top strip, a left rail, a
leaderboard, a bottom action bar, a minimap, a nation card and a toast - plus, at his direction,
the strip's own controls: the title at its left edge, the turn number with two next-turn
controls, and Research, Diplomacy and More.

Three things make this task different from T-002. The map was geometry, and geometry can be
checked by measurement. The interface is **content**: what makes it right is that a string is
drawn, in a box, in the right place, and that a reader can point at the element that carries it.
So every criterion about a label is answered by a drawn `<text>` element whose content is that
string - never by a rectangle in the right place. Second, the layout has to hold at a second
viewport (390x844) where the mockup's proportions do not fit, so the layout is a function with a
stated rule per orientation, not a table of numbers. Third, the page is the deliverable the owner
opens, so it has to look like an interface and not like a diagram: the numbers on it are derived
from the map and the ownership, not invented.

## Approach in one paragraph

Four modules under `src/ui/`, in data order: `format` turns a number into the string the strip
shows, `snapshot` turns `{map, ownership, turn}` into the data the chrome needs, `layout` turns a
viewport into every panel, the map area and every hit rectangle, and `draw` turns the two into an
SVG string. `draw` also composes the screen: the map scene from T-002 goes into a nested `<svg>`
sized to the map area, and the chrome is drawn around it in the same document. Nothing under
`src/ui/` touches the DOM, a clock or `Math.random`, so all of it runs under `node --test`, and
the SVG string is what the tests compare - byte for byte where the criterion asks for it, and by
the elements it carries where the criterion is about content.

## Decisions

| Id | Decision |
|---|---|
| D-001 | Text is drawn as `<text>` with `textLength` and `lengthAdjust="spacingAndGlyphs"` set to its box, so the drawn string occupies exactly the box the layout gave it. No font metrics, no canvas measurement, nothing that needs a browser: a label cannot overflow into its neighbour even if the viewer's font is wider than mine. |
| D-002 | The map area is the largest rectangle that no panel overlaps, not the whole screen behind floating panels: the map is drawn there, and A1's "the map area is the rest of the screen" is read as "the rest of the screen that no panel takes". The rectangle is computed from the panels, so it cannot disagree with them. |
| D-003 | Layout is a function of the viewport with two stated rules, not one table scaled: landscape uses the mockup's shares directly; portrait uses the same shares with a per-panel minimum size and a strip that wraps into two rows, because at 390 wide an 11.8% leaderboard is 46 pixels and an 8-row leaderboard cannot live in it. A2's percentages are asserted at 844x390, which is what it names; A3's invariants are asserted at 390x844. |
| D-004 | The snapshot is derived, not invented: every resource is a documented weight sum over the tiles a player owns, and every delta is a documented per-turn production estimate from the same tiles. They are functions of `{map, ownership}` and nothing else, so the page shows the map's own numbers; the economy task owns the real ones, and this plan says so rather than dressing estimates as history. |
| D-005 | The strip is one row at 844x390 and two rows at 390x844, in a fixed order: title, turn indicator, six resource chips, then Research, Diplomacy and More. A9's "at its left edge" means the title's text box starts at the strip's left edge plus the strip's padding, exactly - 6 pixels - and the test asserts that number, not a range. |
| D-006 | Every mark is drawn from path data defined in `src/ui/draw.mjs` and every colour comes from `src/render/palette.mjs`. No image, no font file, no base64, no remote URL, and the glyphs are geometric shapes of our own - a chevron, a shield, a ship, a plane, a chart - not traces of the mockup. |
| D-007 | Numbers are formatted with K, M and B suffixes, three significant digits at most, and a delta always carries a sign that matches its direction: `+` for a rise, `-` for a fall, and no sign for zero. |

## Module APIs

`src/ui/format.mjs`

    formatValue(n)                 -> string, K/M/B above a thousand, at most one decimal
    formatDelta(n)                 -> string, "+1.2K", "-3", "0" for zero
    signed(n)                      -> "+n", "-n", "0"

`src/ui/snapshot.mjs`

    RESOURCES                      -> the six ids and labels, in the strip's order
    buildSnapshot({ map, ownership, turn, selectedId })
                                   -> { turn, resources[6], nations[<=8], selected, toast }
    resource weights and deltas    -> documented per resource in the module's own table

`src/ui/layout.mjs`

    layoutHud({ viewport })        -> { viewport, orientation, panels, mapArea, strip, hits }
    panels                         -> { strip, rail, leaderboard, actionBar, minimap, card, toast }
    strip                          -> { title, turn, chips[6], controls[3], nextTurn[2] }
    hits                           -> every interactive element, each { id, x, y, w, h }

`src/ui/draw.mjs`

    drawHud({ hud, snapshot })     -> SVG fragment: panels, chips, rows, buttons, glyphs, hits
    drawScreen({ hud, snapshot, mapScene })
                                   -> the whole page SVG: the map in a nested <svg> at the map
                                      area, then the chrome, then the hit rectangles

## Test plan

Every test is named here by the name it will carry, because the acceptance mapping points at
names, not at files.

`tests/unit/hud-layout.test.mjs`
- "at 844x390 every panel is inside the viewport, no two overlap, and the map area has a positive
  area" (A1)
- "every panel is within three percentage points of the mockup's share and anchored to the same
  edge" (A2) - measured against 844x390, each panel's width and height compared with the share in
  `task.md`, and its anchor edge compared with the mockup's: strip to the top, rail to the left
  below the strip, leaderboard to the right under the strip, card to the bottom left, minimap to
  the bottom right, action bar to the bottom centre, toast above the minimap
- "at 390x844 every panel is inside the viewport, no two overlap, and the map area is positive"
  (A3)
- "the title starts at the strip's left edge plus its padding and clears the first chip" (A9) -
  equality on the x, not a range, plus no overlap with the first chip
- "the strip carries the turn number and exactly two next-turn controls, each hit inside the
  strip" (A10) - exactly two, each hit rectangle inside the strip's rectangle
- "the three top-bar controls carry their labels and their hit rectangles clear every other
  element" (A11) - each of Research, Diplomacy and More has a hit rectangle inside the strip that
  overlaps no other control, no next-turn control and no resource chip

`tests/unit/hud-content.test.mjs`
- "the strip shows six resources with a value and a signed delta formatted with K, M and B" (A4)
- "the leaderboard shows eight rows in descending order, numbered, and fewer when fewer nations
  exist" (A5)
- "the card, the action bar and the rail carry their entries with hit rectangles inside their own
  panel" (A6) - the card's five fields and five build buttons, the bar's five entries, the rail's
  five buttons, every hit rectangle inside its own panel and overlapping no other hit rectangle

`tests/unit/hud-draw.test.mjs`
- "every string a panel carries is a drawn text element with that content" (A9, A10, A11) - the
  title, the turn number and the three control labels are each found as `<text>` content in the
  drawn SVG, and a panel drawn with the same layout but no strings does not pass this test
- "the same viewport and snapshot produce a byte-identical SVG" (A7) - twice in a row, and a
  different turn number or a different leaderboard order produces a different string
- "the page is the build's own output and nothing in it is remote or copied" (A8) - the committed
  `demo/index.html` is byte-identical to `buildPage()`, and neither the page nor any source file
  it is built from contains a remote URL, a base64 payload, a font file or an image file

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | hud-layout "at 844x390 every panel is inside the viewport, no two overlap, and the map area has a positive area" |
| A2 | hud-layout "every panel is within three percentage points of the mockup's share and anchored to the same edge" |
| A3 | hud-layout "at 390x844 every panel is inside the viewport, no two overlap, and the map area is positive" |
| A4 | hud-content "the strip shows six resources with a value and a signed delta formatted with K, M and B" |
| A5 | hud-content "the leaderboard shows eight rows in descending order, numbered, and fewer when fewer nations exist" |
| A6 | hud-content "the card, the action bar and the rail carry their entries with hit rectangles inside their own panel" |
| A7 | hud-draw "the same viewport and snapshot produce a byte-identical SVG" |
| A8 | hud-draw "the page is the build's own output and nothing in it is remote or copied" |
| A9 | hud-layout "the title starts at the strip's left edge plus its padding and clears the first chip" and hud-draw "every string a panel carries is a drawn text element with that content" |
| A10 | hud-layout "the strip carries the turn number and exactly two next-turn controls, each hit inside the strip" and the same hud-draw test |
| A11 | hud-layout "the three top-bar controls carry their labels and their hit rectangles clear every other element" and the same hud-draw test |

## Risks, and what is done about it

- **A layout that fits on paper and collides in a browser.** The rectangles are computed by one
  function and the test asserts every pair for overlap at both viewports, so a collision is a
  failing test rather than a surprise on the owner's phone. Text cannot overflow its box because
  of `textLength` (D-001), so the browser cannot break a fit the tests proved.
- **A page that looks like a diagram.** The chrome is drawn after the map in the same document, on
  an opaque panel fill from the palette, with a border and a title on every panel. I will render
  the page and look at it before submitting, and attach the screenshot, because "it passes" and
  "it looks like an interface" are different claims.
- **Numbers that look real and are not.** Every resource and delta is a documented function of the
  tiles a player owns (D-004), and the plan says which ones are production estimates until the
  economy task exists. The alternative - a page full of plausible constants - would pass every
  test and be a lie.
- **A snapshot that drifts from the model.** `buildSnapshot` reads `map.tiles` and
  `ownership.ownedTiles` only; it writes nothing, and the determinism test builds it twice.
- **Portrait becoming a second, untested layout.** A3 is asserted as invariants at 390x844 - all
  panels inside, none overlapping, map positive - so portrait cannot be the orientation that was
  never checked.
- **The two files this task may not touch.** `src/render/**` and `src/core/**` are T-001's and
  T-002's; this task reads them and draws around them, and the page composes their output rather
  than reimplementing it.

## Not doing

- No interaction: hit rectangles are computed and tested, and nothing is wired to them. No click
  handling, no menu opening, no selection, no gestures.
- No game state behind the numbers: no economy, production, combat, diplomacy or turn resolution.
  The snapshot's shape is documented and its numbers are derived; a later task owns the model.
- No artwork, no images, no flags, no icon fonts, no third-party font, and nothing traced from the
  mockup. The mockup stays out of the repository.
- No change to `src/render/` or `src/core/`, and no change to T-002's page contract: the page
  stays generated by `demo/build.mjs` with no imports, no `src=`, no `href=` and no `fetch(`.
- No TypeScript, no dependency, no install step, no bundler. The design document's React and
  PixiJS choice stays deferred to the client task that will consume this core.
