# T-025 - the resource bar: the engine's nine, real rates, and the army panel

Round 0. This is the plan for the task `task.md` registers and `acceptance.md` fixes: thirteen criteria, written by the
requester from the owner's 22:06 decision and revised after the Reviewer's audit of the draft.

## What already exists, so this plan does not rebuild it

- **The engine's table.** `src/core/economy.mjs` exports `RESOURCES` (the nine ids, in order), `RESOURCE_TABLE` (which of
  them are stocks) and the functions the acceptance table names: `stocksOf`, `nationIncome`, `nationYield`, `armyUpkeep`
  in `src/core/army.mjs`, `nationPopulation`. Nothing in this task changes any of them (A13).
- **The army records.** `recordsAt` and `countAt` (`src/core/army.mjs:57-68`) already answer "how many of this type on this
  tile", and `armyUpkeep(units, playerId)` (`army.mjs:73`) already returns the army's own gold cost - the split
  `nationUpkeep` does not give.
- **The strip and its chips.** `src/ui/snapshot.mjs` builds six chips from `CHIP_RESOURCES` and `resourcesFor`, and
  `src/ui/layout.mjs` draws each chip from `chipBoxes` in one row of the strip. The geometry is not the only part that
  has to change: the drawing changes too, because `src/ui/draw.mjs:152` maps the six old chip ids to glyph names and
  `:157` calls `glyph()`, which throws for a name it does not know (`:135-138`). Seven of the engine's nine resources
  have no glyph today, so a nine-row bar drawn by the current code throws on the first chip that has none. §6 is the
  glyph table that fixes it.

## What is wrong today, in the engine's own terms

Five of the six chips are computed in the UI and three of them invent a delta: `population`'s delta is
`floor(population/20)`, `power` is a count of mountain and forest tiles, `tanks` is `floor(population/2500)`, `planes` is
`floor(mountainResource/2)`, and `ships`' delta is the value itself, which claims every ship is gained every step. Seven
of the engine's nine resources - food, iron, minerals, oil, energy, uranium, research - are drawn nowhere. This is the
O-5 defect class the repo already has a name for: a number computed in one place while the thing that spends it lives in
another.

## The design

**1. One table, read from the engine, carrying the label and the glyph with the id.** `src/ui/snapshot.mjs` stops
carrying `CHIP_RESOURCES` as a hand-written list of six and derives the bar's rows from `RESOURCES` and
`RESOURCE_TABLE`: the ids come from `RESOURCES` in its order, whether a row carries a delta comes from
`RESOURCE_TABLE[id].stock === true` at run time, and each id's label and glyph come from **one** table in the same file,
`RESOURCE_ROWS`, keyed by the id and holding `{ label, glyph }`. It is the same object A1 names as "one table" - not a
label table with a glyph table beside it, because two tables is how the drawing and the bar drift apart. A resource added
to the engine appears in the bar with a label and a glyph after one edit here, and a missing entry is a test failure
rather than a throw at first draw.

**2. Each row is the acceptance table's expression, called, not re-derived.** For a player and a state:

- value: `stocksOf(...)` for every row - which is `nationPopulation` for population and `ledger.balanceOf` for gold;
- delta: none for population (a stock); for food, `nationIncome(...).income.food` when `Object.hasOwn(UPKEEP, 'food')`,
  otherwise `nationYield(...).yield.food`; for iron, minerals, oil, energy, uranium and research,
  `nationYield(...).yield[id]`; for gold, `nationIncome(...).income.gold`, which is already net.

The choice between the two food forms is made by the engine's own keys at the call site, exactly as `acceptance.md`
says, so the UI cannot pick the form that happens to look better. No `tile.population`, no mountain counts, no
`floor(...)` of a population: after this the only arithmetic in the bar's path is the engine's.

**3. The army panel.** The card's army figures come from `recordsAt`/`countAt` per unit type, and the gold the army alone
costs comes from `armyUpkeep(units, playerId)` - not from `nationUpkeep`, which returns one combined number with no split.

**4. Nine rows in the strip, as heights and shares at both viewports.** Nine chips do not fit one row at 844x390 - the
strip gives the six 457 pixels between the turn box and the controls, 72 each, and nine would be 46, which does not hold
a 12-pixel glyph and a label like POPULATION at 8px. So the bar becomes a second chip row of five and four.

- **Landscape, 844x390:** three rows of 30 - the two chip rows plus the send control's own row, which keeps the last row
  it owns today (T-017b's D-001, `src/ui/layout.mjs:378-382`). The strip becomes 90 pixels: **90 / 390 = 0.2308**.
- **Portrait, 393x852:** four rows of 30 - three today plus the second chip row - so the strip becomes 120 pixels:
  **120 / 852 = 0.1408**.

Both are the strip growing; nothing is displaced, and the send control keeps its own row at both viewports. The literal
six that the row plan is drawn from is `src/ui/layout.mjs:371` and `:373`, and both become derived from the row count in
`RESOURCE_ROWS`. The palette and the chip design do not move (out of scope: any colour change).

**5. The invented ids leave the UI, all five.** `power`, `tanks`, `ships`, `planes` **and `money`** appear nowhere under
`src/ui/` afterwards, including the chip list, the card, the labels and the glyph table. `money` is the one the plan
first left out: `src/ui/snapshot.mjs:25-32` lists it, `resourcesFor` (`:136-146`) builds from it and
`src/ui/draw.mjs:152` carries it, while the engine's resource is `gold` and `money` is not in `RESOURCES`. It is replaced
by `gold` like the other four are replaced by nothing.

## The tests, and what each would fail on

- **A1** the bar draws exactly the nine ids in `RESOURCES`, in order, from one table that carries each id's label and
  glyph (`RESOURCE_ROWS`), and **every row's glyph name resolves in `GLYPHS`** - `Object.hasOwn(GLYPHS, row.glyph)` for all
  nine, asked of the drawing's own table rather than of the row about itself, which is why `GLYPHS` is exported from
  `src/ui/draw.mjs` (A-102 point 3). A row carrying `glyph: 'grain'` when `GLYPHS`
  has no `grain` is the same throw as today's `undefined`, so "carries a string" is not the assertion. Same discipline as
  A4 deriving its expectation from `RESOURCE_TABLE`. Fails on a missing id, an extra id, a wrong order, an id with no
  label, an id whose glyph name `GLYPHS` does not hold, and on any resource id in the drawing that is not in that table.
- **A2** a scan of every file under `src/ui/` for `power`, `tanks`, `ships`, `planes` and `money` fails on a hit, where a
  **hit** is one of those five appearing as a quoted id or as a key in a table that carries labels or glyphs - not the
  word appearing in prose. The comments that explain the old behaviour are rewritten in the engine's words rather than
  exempted: an exemption list is how a scan rots. `src/ui/snapshot.mjs:94`'s "the ships row" is one of them.
- **A3** each row's value and delta equals the acceptance table's expression, computed in the test from the engine and
  compared to what the UI returned. Fails if the UI computes anything itself.
- **A4** a row has a delta exactly when its `RESOURCE_TABLE` entry is not a stock, with the expectation derived from
  `RESOURCE_TABLE` at test time - so a hard-coded list in the UI cannot pass.
- **A5** a fixture with iron on mountains, oil on desert and uranium at its minimum, all non-zero: every one of the nine
  rows shows the engine's value for it. Fails if any row reads a literal or a mock.
- **A6** the mutation: a change inside the engine function a row reads makes the test fail, then is reverted. Recorded in
  the repo's usual form, with the run's output.
- **A7** the `tests/unit/hud-layout.test.mjs` assertions that prove the panels' shares and the portrait leaderboard are
  updated rather than deleted, each still pointing at the property it proves; where nine rows make an old assertion
  inexpressible, its replacement says in its name what it now checks and why the old one could not survive.
- **A8** the army panel's count per type equals `countAt` on a fixture with more than one unit type, and its army gold
  equals `armyUpkeep(units, playerId)` - both compared to the engine, not to a number written in the test.
- **A9** renders at 844x390 and 393x852, inspected by eye, recorded in the completion report. No assertion stands in for
  the looking.
- **A10** the same seed and orders run twice give the same bar.
- **A11** the completion report separates rule correctness and determinism, feature completeness, performance under load,
  and record correctness, and says of none of them that the engine is sound.
- **A12** every render message labels the provisional palette; the turn counter and end-turn control stay in the page.
- **A13** no `src/core` change: the diff for this task touches no file under `src/core`. If a number the bar needs is not
  exposed, the task stops and reports it rather than computing it in the UI.

## How the evidence is run

- `node --test "tests/**/*.test.mjs"` for the gate, at every submit.
- The A6 mutation as a recorded run, in the form `agents/muse/evidence/t017b-*.out.txt` already uses: green, the engine
  line changed, red, reverted, green.
- The renders as files plus a written inspection of what was looked at, at both sizes.

## What this plan leaves out

The final visual design of the bar and where it sits in the portrait layout - that is the visual stage. Any palette or
colour change. Ships and aircraft as stocks, which T-022 owns. The interaction wiring, which T-017b landed.

## Risks, and how the plan handles them

- **Nine rows will not fit as six did.** Handled by the two-row geometry above and by A9's renders, which are the only
  honest judge of crowding. If two rows crowd the strip at 393x852, the plan reports it rather than shrinking the type.
- **A delta the engine does not expose.** A13 stops the task instead of computing it in the UI; that is the rule that
  produced this task in the first place.
- **The layout assertions in A7.** They are the ones most likely to be "updated" into something that no longer proves
  anything, so the replacement names the property in its own name.

## Carried from T-017b round 5 - three judgement calls Main accepted, recorded here because the round's own record is frozen

T-017b's candidate is approved at `dc3d4e7` and its code is on main under A-098; its round notes cannot take new commits
without moving an approved candidate, so the three calls that shape the code the owner will press live here.

1. **A refusal is drawn in the toast band, not in a new surface.** O-10's fix reuses the two text slots the layout already
   had, so nothing moved to make room and the initial drawing stayed byte-identical. A third line, a new panel or a
   reflowed strip was rejected as a different round.
2. **An overlong refusal is cut at a word boundary with an ellipsis, using a measured width model rather than a character
   count.** The table in `src/ui/text-width.mjs` is Chrome's own measurement of the page's font stack at 8px; the worst
   page-reachable reason went from 219.75px to 149.58px inside a 168px box, and a line that already fitted comes back
   identical, which is why A3's golden is untouched.
3. **PORT builds a harbour; DEFENSE POST and MISSILE SILO are drawn and do not press.** The mockup keeps its five labels
   and its layout, the engine gets no invented building to make a button work, and the six inert controls are listed in
   `src/ui/snapshot.mjs` with the reason rather than left to be guessed.

## The two test re-baselines this round depends on, and who lands them

The two majors below both turn on who lands a re-baseline, so this is Main's ruling at 04:48 EET on 2026-12-08, written
here as the plan's own commitment. **Neither test moves before the code does.** The reviewer authors both changes, inside
the code round, riding in with the code that makes them true, in the same submission. No re-baseline lands on main ahead
of the code, and the architect does not write either one: a re-baseline the architect writes for a test that gates the
architect is not a re-baseline.

1. **`tests/adversarial/hud-screen.test.mjs`, the `strip` entry.** It asserts `[null, 0.1538]` with a three-point
   tolerance (`:36`, `:58`, `:62`), which is today's 60/390. The code round makes the strip 90 pixels at landscape, so the
   number becomes **0.2308** (90/390) there and **0.1408** at portrait (120/852). The reviewer writes both numbers, keeps
   the tolerance, and the assertion must still fail if the strip grows for any reason other than the second chip row.
2. **`tests/unit/screen-a3-diff.test.mjs`, T-017b's A3 golden - by a fixture, not by re-pointing.** The chips are emitted
   inside the strip from `snapshot.resources` (`src/ui/draw.mjs:153-160`), so nine rows change that drawing at base
   geometry as much as at the shipped one, and an assertion cannot be both unchanged and green. Main's ruling at 04:50 EET
   is that it is not re-pointed: the moment the old assertion points at a new golden, the criterion approved at `dc3d4e7`
   stops being the thing that was approved. Instead the round adds a **six-chip fixture** that draws the T-017b bar at base
   geometry, and `:67-70` keeps comparing against `t017b-a3-golden-844x390.svg` **byte for byte, unchanged and green**.
   `:73` and `:130` are carried by the same fixture and the same sentence: unchanged, and still green. The new bar gets
   its own golden alongside them, so the new work carries its own proof and the old proof keeps proving the old thing.

A9's renders then judge crowding against the stated heights: three rows of 30 at 844x390, four at 393x852.

## 6. The glyph table: nine names, two that exist and seven that are new

`GLYPHS` (`src/ui/draw.mjs:82-134`) holds thirteen names today - ring, coin, bolt, hull, sail, wing, shield, chart,
compass, gear, pennant, send, city - and `glyph()` throws for any name it does not hold (`:135-138`). Five of the engine's
nine resources have nothing there and a sixth has only a word. So `chipGlyphs` is not a rename: the round adds seven path
shapes to `GLYPHS`, each drawn in the same 12-pixel box as the thirteen, one path each, no new colour (palette is out of
scope). `RESOURCE_ROWS` names them, and A1 asserts each name resolves in `GLYPHS`.

| engine id | label | glyph | in `GLYPHS` today? |
| --- | --- | --- | --- |
| `population` | POPULATION | `people` | no - new path: two heads over a shoulder line |
| `gold` | GOLD | `coin` | yes - reuses the existing coin |
| `food` | FOOD | `grain` | no - new path: an ear of wheat on a stalk |
| `iron` | IRON | `ingot` | no - new path: a trapezoid ingot in three-quarter view |
| `minerals` | MINERALS | `crystal` | no - new path: a faceted shard |
| `oil` | OIL | `drum` | no - new path: a barrel with two hoops |
| `energy` | ENERGY | `bolt` | yes - reuses the existing bolt |
| `uranium` | URANIUM | `atom` | no - new path: a nucleus with one orbit ring |
| `research` | RESEARCH | `flask` | no - new path: a conical flask with a neck |

Two reuses and seven new shapes is the honest count: the alternative, bending an existing glyph like `shield` onto
population, would draw something the label does not say. The seven are listed here so the code round adds them knowingly
rather than discovering at first draw that `glyph()` is strict - which is the throw this section exists to close.

### A-102 - Main's ruling at 04:52 EET on 2026-12-08, written verbatim

1. `tests/unit/screen-a3-diff.test.mjs:73` keeps its panel-level half unchanged - card, actionBar, minimap and toast
   byte-identical, rail and leaderboard following the strip, map frame untouched. Its strip-level half - the removed/added
   counts and the four added objects - moves to the new golden. That half cannot survive: the now side is the shipped
   drawing, so nine chips make added a dozen and removed more than one, and no fixture rescues it.
2. `layoutStrip` takes the row set it lays out as an input, the way it already takes rows and the strip geometry. The
   six-chip fixture draws through the same layout path as the shipped bar. No hand-built hud in the test - a second copy of
   the geometry is the thing T-017b's own task.md rules out.
3. `GLYPHS` is exported so A1 can ask the drawing's own table.

Point 1 supersedes the sentence above that said `:73` is carried by the fixture unchanged: its panel-level half is, and its
strip-level counts are not. Points 1 and 2 together are what the code round builds; the round does not redraft the plan
again, and rounds 4 and 5 stay for the code.

### A-103 - Main's ruling at 04:53 EET on 2026-12-08, written verbatim

The glyph travels with the row. `buildSnapshot` copies `glyph` from `RESOURCE_ROWS` into each resource row, and
`drawStrip` reads `resource.glyph` instead of looking it up by id. `RESOURCE_ROWS` keeps exactly the nine engine ids A1
asserts, so the fixture's six old ids never enter the table and never trip A2's scan - it supplies its own six rows with
their own glyph names and draws through the same code as the shipped bar.
