# Plan - T-003 screen HUD (revision 1)

Revision 1 answers the four objections in R-0-plan, and the orchestrator's ruling on O-3. What
changed, and for which finding, is the last section. The eleven criteria in `acceptance.md` are
unchanged and are the only thing the tests are written against.

## What changed since the previous round

This is T-003's second round. Reading the files at HEAD first, as the standing order requires:
`acceptance.md` is unchanged since `7722d57` (A1 to A11 as they were), `task.md` unchanged, and
the plan's own round-0 candidate is `5016ae5`. Since then the orchestrator landed `d8640dc`, which
reverts the `loop/config.json` line from `745b5b1` - the reviewer's finding L-1, and the ruling is
that the guard stays absolute rather than gaining an exception for the file it protects. The
orchestrator also ruled on O-3: A1 stands as the requester wrote it, and the map fills the screen.

## Understanding

T-002 draws a map. This task puts the interface the owner showed around it, at 844x390, in the
proportions of his mockup, drawn entirely by our own code: a top strip, a left rail, a
leaderboard, a bottom action bar, a minimap, a nation card and a toast - plus, at his direction,
the strip's own controls: the title at its left edge, the turn number with two next-turn
controls, and Research, Diplomacy and More.

Two things make this task different from T-002. The map was geometry, and geometry can be checked
by measurement. The interface is **content**: what makes it right is that a string is drawn, in a
box, in the right place, and that a reader can point at the element that carries it. So every
criterion about a label is answered by a drawn `<text>` element whose content is that string -
never by a rectangle in the right place - and every value on a panel is a string a test can look
for. Second, the page the owner opens must look like the interface he showed: the map runs the
full screen and the chrome floats on it, the numbers are the map's own, and the panels are drawn
by our code rather than assembled from anything borrowed.

## Approach in one paragraph

Five modules under `src/ui/`, in data order: `format` turns a number into the string a panel shows,
`snapshot` turns `{map, ownership, turn}` into the data the chrome needs, `layout` turns a viewport
into every panel and every hit rectangle, `draw` turns the two into an SVG string, and `screen` is
the one function the page calls: it builds the demo's world, then the snapshot, the layout and the
drawing, and returns the page's whole SVG. The page and the tests call that same export, so what
the page draws is a function call and not a string a test has to grep for. `draw` also
composes the screen: T-002's map scene is fitted to the full viewport and drawn first, in a nested
`<svg>` the size of the screen, and the chrome is drawn over it on opaque panel fills. Nothing
under `src/ui/` touches the DOM, a clock or `Math.random`, so all of it runs under `node --test`,
and the SVG string is what the tests compare - byte for byte where the criterion asks for it, and
by the elements it carries where the criterion is about content.

## Decisions

| Id | Decision |
|---|---|
| D-001 | Text is drawn as `<text>` with `textLength` and `lengthAdjust="spacingAndGlyphs"` set to its box, so the drawn string occupies exactly the box the layout gave it. No font metrics, no canvas measurement, nothing that needs a browser: a label cannot overflow into its neighbour even if the viewer's font is wider than mine. |
| D-002 | The map fills the viewport and the panels float over it: `mapArea` is the viewport rectangle, asserted by equality at both viewports, and the map scene is fitted to it with `fitCamera`. The chrome is drawn after the map, on opaque panel fills, exactly as the mockup has it. The free rectangle from round 0 is deleted, not kept. |
| D-003 | Layout is a function of the viewport with two stated rules, not one table scaled: landscape uses the mockup's shares directly; portrait uses the same shares with a per-panel minimum size and a strip that wraps into two rows, because at 390 wide an 11.8% leaderboard is 46 pixels and an 8-row leaderboard cannot live in it. A2 names the mockup's shares and no viewport; the mockup is 1440x810 landscape, so its shares are asserted at the landscape viewport this task targets, 844x390, and A3's invariants govern 390x844. |
| D-004 | The snapshot is derived, not invented: every resource is a documented weight sum over the tiles a player owns, and every delta is a documented per-turn production estimate from the same tiles. They are functions of `{map, ownership}` and nothing else, so the page shows the map's own numbers; the economy task owns the real ones, and this plan says so rather than dressing estimates as history. |
| D-005 | The strip is one row at 844x390 and two rows at 390x844, in a fixed order: title, turn indicator, six resource chips, then Research, Diplomacy and More. A9's "at its left edge" means the title's text box starts at the strip's left edge plus the strip's padding, exactly - 6 pixels - and the test asserts that number, not a range. |
| D-006 | Every mark is drawn from path data defined in `src/ui/draw.mjs` and every colour comes from `src/render/palette.mjs`. No image, no font file, no base64, no remote URL, and the glyphs are geometric shapes of our own - a chevron, a shield, a ship, a plane, a chart - not traces of the mockup. |
| D-007 | Numbers are formatted with K, M and B suffixes, three significant digits at most, and a delta always carries a sign that matches its direction: `+` for a rise, `-` for a fall, and no sign for zero. |
| D-008 | The nation card has an exact shape - `{ id, name, color, population, incomePerTurn, manpower, stability }` - one derivation per field, and two of them, manpower and stability, are **declared placeholders** because the model has no such field. Every label in the card, the rail, the action bar and the strip is pinned to a string, so a dropped label is a failing test rather than a quiet omission. |
| D-009 | A nation's display name comes from a fixed table keyed by player id, with the id itself as the documented fallback: deterministic, never generated per call. A5's eight-row clause is proven on a synthetic snapshot and the demo page shows the map's real nations - two - and the plan says both. |

## Module APIs

`src/ui/format.mjs`

    formatValue(n)                 -> string, K/M/B above a thousand, at most one decimal
    formatDelta(n)                 -> string, "+1.2K", "-3", "0" for zero
    signed(n)                      -> "+n", "-n", "0"

`src/ui/snapshot.mjs`

    RESOURCES                      -> the six ids and labels, in the strip's order
    NATION_NAMES                   -> the fixed name table of D-009, id to display name
    buildSnapshot({ map, ownership, turn, selectedId })
                                   -> { turn, resources[6], nations[<=8], selected, toast }
    resources[]                    -> { id, label, value, delta }
    nations[]                      -> { id, name, color, value, rank }, descending by value
    selected                       -> { id, name, color, population, incomePerTurn, manpower,
                                        stability }, exactly the shape D-008 defines
    every derivation               -> one documented table in the module, one row per number,
                                      with the two placeholders marked PLACEHOLDER

`src/ui/layout.mjs`

    layoutHud({ viewport })        -> { viewport, orientation, mapArea, panels, strip, hits }
    mapArea                        -> the viewport rectangle, by definition (D-002)
    panels                         -> { strip, rail, leaderboard, actionBar, minimap, card, toast }
    strip                          -> { title, turn, chips[6], controls[3], nextTurn[2] }
    hits                           -> every interactive element, each { id, x, y, w, h }

`src/ui/draw.mjs`

    drawHud({ hud, snapshot })     -> SVG fragment: panels, chips, rows, buttons, glyphs, hits
    drawScreen({ hud, snapshot, mapScene })
                                   -> the whole page SVG: the map in a nested <svg> the size of the
                                      viewport, then the chrome over it, then the hit rectangles

`src/ui/screen.mjs`

    DEMO                           -> the demo's world and viewport: 24x18, seed 7, two players,
                                      844x390, turn 12
    demoWorld(config)              -> { map, ownership, turn }: the same map and the same two
                                      expanded territories the page draws, built by the same code
    demoScreen({ map, ownership, turn, viewport })
                                   -> the page's whole SVG: buildSnapshot, layoutHud, fitCamera,
                                      buildScene, drawScreen, in that order

## The strings, pinned

Every string a test looks for is fixed here, so the code cannot quietly rename one:

- title: `TERRITORY FRONTIER`; turn indicator: `TURN` and the number; next-turn controls: two
  chevrons; top-bar controls: `RESEARCH`, `DIPLOMACY`, `MORE`.
- resource chips, in order: `POPULATION`, `MONEY`, `POWER`, `TANKS`, `SHIPS`, `PLANES`.
- nation card fields: `POPULATION`, `INCOME/TURN`, `MANPOWER`, `STABILITY`, and the nation's name
  as the card's own title.
- build buttons on the card: `CITY`, `FACTORY`, `PORT`, `DEFENSE POST`, `MISSILE SILO` - the first
  five of the seven build systems the design document's section 2 names, in the document's order.
  Section 2 names seven - City, Factory, Port, Defense Post, Missile Silo, SAM Launcher, Warship -
  and this screen shows five; SAM Launcher and Warship arrive with the build task that implements
  them, so no label here invents a building the design does not name.
- action bar: `ATTACK`, `EXPAND`, `FORTIFY`, `SUPPLY`, `RETREAT`.
- rail: `MAP`, `ARMY`, `NAVY`, `BUILD`, `STATS`.

## Test plan

Every test is named here by the name it will carry, because the acceptance mapping points at
names, not at files.

`tests/unit/hud-layout.test.mjs`
- "at 844x390 every panel is inside the viewport, no two panels overlap, and the map area equals
  the viewport" (A1) - the map area compared with the viewport by equality, not by area
- "every panel is within three percentage points of the mockup's share and anchored to the same
  edge" (A2) - each panel's width and height compared with the share in `task.md`, and its anchor
  edge compared with the mockup's: strip to the top, rail to the left below the strip, leaderboard
  to the right under the strip, card to the bottom left, minimap to the bottom right, action bar to
  the bottom centre, toast above the minimap
- "at 390x844 every panel is inside the viewport, no two overlap, and the map area equals the
  viewport" (A3)
- "the title starts at the strip's left edge plus its padding and clears the first chip" (A9) -
  equality on the x, not a range, plus no overlap with the first chip
- "the strip carries the turn number and exactly two next-turn controls, each hit inside the
  strip" (A10) - exactly two, each hit rectangle inside the strip's rectangle
- "the three top-bar controls carry their labels and their hit rectangles clear every other
  element" (A11) - each of Research, Diplomacy and More has a hit rectangle inside the strip that
  overlaps no other control, no next-turn control and no resource chip

`tests/unit/hud-content.test.mjs`
- "the strip shows six resources with a value and a signed delta formatted with K, M and B" (A4) -
  the formatted strings are asserted, not the raw integers
- "the leaderboard draws eight rows numbered 1 to 8 in descending value order, each a drawn
  swatch, name and formatted value" (A5, first clause, on a synthetic eight-nation snapshot)
- "the leaderboard draws one row per nation, in order, when there are fewer than eight" (A5,
  second clause, on two nations and on one)
- "the demo screen draws one leaderboard row per player in DEMO" (A5, the join between the two
  clauses: the test calls `demoScreen(demoWorld(DEMO))` - the same export the page calls - and
  counts the rows it drew. No vm, no grep, and no way for the page and the test to diverge,
  because a page that draws nothing makes this call return nothing to count)
- "the card shows its five fields and its five build buttons as drawn text, and every hit
  rectangle sits inside its own panel and no two hit rectangles intersect" (A6) - each field
  asserted as a drawn text element carrying its label and its formatted value; each build button,
  action-bar entry and rail button a drawn text element with its label; every hit rectangle the
  layout returns checked inside the panel it belongs to; and **every pair of hit rectangles
  checked for intersection, pairwise across all of them** - the card's five build buttons, the
  action bar's five entries and the rail's five buttons against each other, not only each against
  its panel. A hit rectangle may not cross the edge of a panel it does not belong to, because A6's
  words are "inside its own panel". The negative case stays: a snapshot missing one card field
  fails the test, and so does a layout whose two build buttons are drawn on top of each other

`tests/unit/hud-draw.test.mjs`
- "every string a panel carries is a drawn text element with that content" (A9, A10, A11) - the
  title, the turn number, the three control labels, the six chip labels, the card's five labels,
  the five build buttons, the five action-bar entries and the five rail buttons are each found as
  `<text>` content in the drawn SVG; the control case is a screen drawn with the same layout and no
  strings, which fails the test
- "the same viewport and snapshot produce a byte-identical SVG" (A7) - twice in a row, and a
  different turn number or a different leaderboard order produces a different string
- "the page is the build's own output and nothing in it is remote or copied" (A8) - the committed
  `demo/index.html` is byte-identical to `buildPage()`, and neither the page nor any source file
  it is built from contains a remote URL, a base64 payload, a font file or an image file

## What the page will show, and what the tests prove

The demo page shows the map's **real** nations - two, because `demo/build.mjs` gives two players a
start - so its leaderboard has two rows, which A5's second clause allows. A5's eight-row clause is
proven on a synthetic eight-nation snapshot, because the page cannot produce eight nations until a
later task gives the game more players. The third A5 test is the join between the two: it runs the
built page and asserts its row count equals the demo's player count, so the page and the tests
cannot drift apart while both stay green.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | hud-layout "at 844x390 every panel is inside the viewport, no two panels overlap, and the map area equals the viewport" |
| A2 | hud-layout "every panel is within three percentage points of the mockup's share and anchored to the same edge" |
| A3 | hud-layout "at 390x844 every panel is inside the viewport, no two overlap, and the map area equals the viewport" |
| A4 | hud-content "the strip shows six resources with a value and a signed delta formatted with K, M and B" |
| A5 | hud-content "the leaderboard draws eight rows numbered 1 to 8 in descending value order...", "the leaderboard draws one row per nation...", and "the demo screen draws one leaderboard row per player in DEMO" |
| A6 | hud-content "the card shows its five fields and its five build buttons as drawn text, and every hit rectangle sits inside its own panel and no two hit rectangles intersect" |
| A7 | hud-draw "the same viewport and snapshot produce a byte-identical SVG" |
| A8 | hud-draw "the page is the build's own output and nothing in it is remote or copied" |
| A9 | hud-layout "the title starts at the strip's left edge plus its padding and clears the first chip" and hud-draw "every string a panel carries is a drawn text element with that content" |
| A10 | hud-layout "the strip carries the turn number and exactly two next-turn controls, each hit inside the strip" and the same hud-draw test |
| A11 | hud-layout "the three top-bar controls carry their labels and their hit rectangles clear every other element" and the same hud-draw test |

## Risks, and what is done about it

- **A panel that draws its labels and not its values.** The failure the owner named, and O-1's
  finding. Every value on every panel is a string in the snapshot, and the A6 and hud-draw tests
  look for the formatted value as `<text>` content, with a negative case that a snapshot missing a
  field fails.
- **A layout that fits on paper and collides in a browser.** The rectangles are computed by one
  function and the test asserts every pair for overlap at both viewports. Text cannot overflow its
  box because of `textLength` (D-001).
- **A page that looks like a diagram.** The map is full-bleed, the chrome is drawn over it on
  opaque panels with borders and titles, and I will render the page and look at it before
  submitting, and attach the screenshot.
- **Numbers that look real and are not.** Every number is a documented function of the tiles a
  player owns; manpower and stability are marked PLACEHOLDER in the module and named in D-008, and
  the deltas are production estimates named in D-004. Nothing in the UI presents a delta as a
  measured past value.
- **Two snapshots, two stories.** A5's clauses are proved on different snapshots, which is stated
  above and joined by the page test, so "it passes" always means "on the snapshot named here".
- **The two directories this task may not touch.** `src/render/**` and `src/core/**` are T-001's
  and T-002's; this task reads them and draws around them.

## Not doing

- No interaction: hit rectangles are computed and tested, and nothing is wired to them. No click
  handling, no menu opening, no selection, no gestures.
- No game state behind the numbers: no economy, production, combat, diplomacy or turn resolution.
  The snapshot's shape is documented and its numbers are derived; a later task owns the model.
- No artwork, no images, no flags, no icon fonts, no third-party font, and nothing traced from the
  mockup. The mockup stays out of the repository.
- No change to `src/render/` or `src/core/`, and no change to T-002's page contract: the page
  stays generated by `demo/build.mjs` with no imports, no `src=`, no `href=` and no `fetch(`.
- No TypeScript, no dependency, no install step, no bundler.

## What changed in revision 1

| Finding | Change |
|---|---|
| O-3 (and the orchestrator's ruling) | D-002 rewritten: the map fills the viewport, `mapArea` equals the viewport by definition, the map scene is fitted to it and the chrome floats over it on opaque panel fills. The free rectangle is deleted rather than kept. The A1 and A3 tests now assert the equality, and the A1 test name says so |
| O-1 | D-008 added: the card's exact shape, one derivation per field, manpower and stability declared PLACEHOLDER. Every string in the card, the rail, the action bar and the strip is pinned in the plan. The A6 test now asserts each field as drawn text carrying its formatted value, with a negative case, and hud-draw covers every label, not only the strip's |
| O-2 | D-009 added: a fixed name table keyed by player id with the id as fallback. A5 split into three named tests - eight rows on a synthetic snapshot, fewer rows in order, and the page's row count equal to the demo's player count - and the plan says in one place that the page shows two nations while the eight-row case is proven on a synthetic one |
| O-4 | D-003's sentence replaced with the reason that is true of the file: A2 names the mockup's shares and no viewport, the mockup is landscape, so the shares are asserted at 844x390 and A3 governs 390x844 |
| note: A4 formatting | The A4 test asserts the formatted string, not the raw integer |
| note: D-004 in the module | D-004's sentence about estimates is required in `snapshot.mjs` itself, not only in the plan |

## What changed in revision 2

| Finding | Change |
|---|---|
| O-5 | The A6 test gets the clause back in its name and in its body: every hit rectangle inside its own panel, and **no two hit rectangles intersecting, pairwise across every hit the layout returns** - the card's build buttons, the action bar's entries and the rail's buttons against each other, not only each against its panel. The negative case now includes a layout whose two build buttons sit on top of each other |
| O-6 | The card's five build buttons are the first five of the design document's seven, in its order: `CITY`, `FACTORY`, `PORT`, `DEFENSE POST`, `MISSILE SILO`. D-008 and the plan's pinned strings say the same five, and both now say that section 2 names seven and this screen shows five |
| O-7 | A fifth module, `src/ui/screen.mjs`, exports `DEMO`, `demoWorld(config)` and `demoScreen({ map, ownership, turn, viewport })`. The page calls `demoScreen(demoWorld(DEMO))`, and the A5 join test calls the same export and counts the rows it drew. No vm, no grep, and a page that draws nothing fails the test because the function returns nothing to count. D-010 records the choice |
