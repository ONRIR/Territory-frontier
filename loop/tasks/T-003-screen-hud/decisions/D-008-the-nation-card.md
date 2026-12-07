# D-008 - The nation card's exact shape, its derivations, and the two fields that are placeholders

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect (revision 1, answering O-1)

A6 says the card "shows the selected nation's name, population, income per turn, manpower and
stability, and its five build buttons". Round 0's plan left `selected` undefined, and the model has
no name, income, manpower or stability to read. This decision fixes the shape and the source of
every field, so the implementation cannot invent one quietly.

`selected` is exactly:

    { id, name, color, population, incomePerTurn, manpower, stability }

| Field | Source | Why |
|---|---|---|
| `id` | the player id in `ownership` | the model's only identity |
| `name` | the fixed name table of D-009 | deterministic, never generated per call |
| `color` | `playerColor(id, playerIds)` from `src/render/palette.mjs` | the same colour the map uses for that player, so the card and the map agree |
| `population` | sum of `tile.population` over the tiles the player owns | the same number the strip's population chip shows - one derivation, two places |
| `incomePerTurn` | `floor(sum of tile.resource over owned tiles / 10)` | the money delta D-004 already defines |
| `manpower` | **PLACEHOLDER**: `floor(population / 4)` | the model has no manpower; the economy task owns it |
| `stability` | **PLACEHOLDER**: `50 + min(20, floor(owned tiles / 5))` | the model has no stability; the economy task owns it |

The two placeholders are marked `PLACEHOLDER` in the module's own table, with the sentence that the
economy task replaces them, and this plan says so rather than letting a card of invented numbers
look like data. A placeholder that is declared is a debt; one that is not is a lie.

The five build buttons are the **first five of the design document's seven** build systems, in the
document's order: `CITY`, `FACTORY`, `PORT`, `DEFENSE POST`, `MISSILE SILO`. Section 2 names seven
- City, Factory, Port, Defense Post, Missile Silo, SAM Launcher, Warship - and this screen shows
five, because A6 asks for five; SAM Launcher and Warship arrive with the build task that
implements them. Round 1 of this plan said `BARRACKS` here, which the design never names: a card
offering a building the document does not have, while three it does have are missing, is the
interface disagreeing with the design in the one place a player looks to build.

Each is drawn as our own glyph plus a text label, with no image and no portrait, because
`task.md` says the card is text and glyphs only.

Every one of those strings is pinned in `plan.md` under "The strings, pinned", and the A6 test
asserts each field as a drawn `<text>` element carrying its label and its formatted value, with a
negative case: a snapshot with one field removed must fail it.
