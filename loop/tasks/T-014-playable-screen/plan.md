# T-014 - The playable screen: the controls command, and the panels show real state

Revision 2, 2026-12-07. Architect: Muse.

Revision 2 folds the owner's ruling of 14:45: a match not decided within the step limit ends as a draw, his
own third ending, and no rule changes in this task - the siege idea goes to RUN-003 with its measured case
(D-004). Revision 1 left that question open to the owner; this revision records the answer.

## What this task is, in one paragraph

T-003 drew the HUD and T-007 gave it a portrait layout, but the screen is still a picture: its numbers come
from `src/ui/snapshot.mjs`'s own table, two of them are marked PLACEHOLDER, and nothing the player can press
reaches the engine. T-014 makes the screen the game's face. A press becomes a command the engine validates, a
step advances the world by exactly one tick, and every number drawn traces to the state the screen was given.

## What exists now, read rather than assumed

- `src/ui/screen.mjs` exports `demoWorld(config)` and `demoScreen({ map, ownership, turn, viewport })`, which
  builds a snapshot and draws it. It takes a map and an ownership, not a game state, so it has no treasury,
  no units, no tax level and no buildings to read.
- `src/ui/snapshot.mjs` derives the strip and the card from the tiles a player owns. Two card fields are
  marked PLACEHOLDER at lines 142 and 144: `manpower` (population / 4) and `stability` (50 + tiles / 5).
- `src/ui/draw.mjs` exports `drawHud({ hud, snapshot, mapScene })` and `drawScreen({ hud, snapshot, mapScene, overlay })`.
  Every panel and every hit rectangle exists there; T-014 gives the rectangles meaning rather than adding more.
- `src/core/simulation.mjs` exports `createState({ width, height, seed, players, budget })`, `step({ state, commands })`
  and `mapController`. `src/core/commands.mjs` exports `COMMAND_TYPES` (`expand`, `build`, `upgrade`, `end-step`,
  `recruit`, `move`) and `validateCommand`. `src/core/economy.mjs` and `src/core/ledger.mjs` own spending.
- `demo/build.mjs` inlines `PAGE_MODULES` into one page with no imports, no `src=`, no `href=` and no `fetch(`.

So the gap is exact: the screen has no `state`, and the controls have no commands.

## Approach

1. **`demoScreen` takes the state and the commands.** Its signature becomes
   `demoScreen({ state, commands = [], selected = null, viewport = DEMO.viewport })` and it returns
   `{ svg, state, controls, refused }`: the bytes it drew, the state after the step, the hit rectangles it drew
   with the command each one issues, and the commands the engine refused. `state` is what `createState` returns,
   so the screen reads treasury, units, tax level and buildings instead of guessing them. The old
   `{ map, ownership, turn }` shape stays as a thin wrapper so T-003's and T-007's tests keep running unchanged.
2. **A control is a hit rectangle plus a command, and both are data.** `controls` is a list of
   `{ id, rect, command }` built by the same code that draws the rectangle, so a test asserts the drawn `<rect>`
   and the command from one list rather than from two that can drift. Nothing on the page is script: the page
   is bytes, and the click handler that reads `controls` is the caller's, not the page's.
3. **The three commands the task names.** A build button issues `{ type: 'build', playerId, tile, building, level: 1 }`
   for the building id it carries on the selected tile; the action bar's expand issues `{ type: 'expand', playerId, tile }`;
   the next-turn control issues `{ type: 'end-step', playerId }` and the caller runs `step` exactly once.
4. **The snapshot reads the state.** `buildSnapshot` takes `{ state, selectedId }` as well as the old shape, and
   the card's numbers come from the treasury, the units and the buildings. The two PLACEHOLDER fields are
   replaced by values the state actually has (D-003), so nothing on the screen is invented.

## Decisions a reviewer could dispute

- **D-001 - the control table is data, drawn and dispatched from one source.** Why a hit rectangle is not
  enough on its own, and how a test proves the rectangle and the command agree.
- **D-002 - `demoScreen` returns the state it stepped, and the wrapper for the old shape.** Why the engine is
  stepped by the caller rather than inside the draw, and what "the same state and the same commands draw the
  same bytes" means when a step mutates.
- **D-003 - manpower and stability are removed, not faked.** What the card draws instead, and why a renamed
  derivation of the same guess would be worse than removing the field.
- **D-004 - the churn: what the screen owes the player, and what it does not decide.** D-009 hands the siege
  rule to T-014. This decision says what T-014 does about it: the screen shows the numbers that explain a
  frontier that will not move and gives the player the actions that change them, and the rule itself is asked
  of the owner with the measured case rather than changed here.

## Test plan, criterion by criterion

- **A1** A test builds a state with money, selects a tile, issues the build control's own command through the
  same path the page uses, and asserts: the engine accepted it, the building exists in the state, the card's
  `<text>` carries the building's name from `src/core/buildings.mjs`, and the same call on a state without the
  money is refused with the drawn bytes identical to the call before it. Mutation to prove it: remove the
  affordability branch and the byte-identity assertion fails.
- **A2** One `end-step` and one `step`, asserting the tick rose by exactly one, the strip's turn text reads the
  new number, and the treasury text changed by the income the economy computed - both parsed out of the drawn
  SVG's `<text>` nodes, never from the snapshot.
- **A3** A scan of the drawn SVG for the string `PLACEHOLDER` (none may appear) plus a test that every number
  drawn on the card and the strip equals a value read from the state it was given: treasury gold, income,
  tiles owned, unit count, tax level. The snapshot's own table is never the source in the assertion.
- **A4** At 390x844 and 844x390, every panel's boxes are inside that panel, no two panels intersect, and every
  string the screen intends to draw appears as a `<text>` element with that content. T-007's O-1 is the reason
  this is per panel and not per viewport.
- **A5** `demo/build.mjs` regenerates `demo/index.html`; the test asserts the committed page is byte-identical
  to the build's output, contains no `<script`, no `src=`, no `href=` and no `fetch(`, and that the bytes it
  draws equal the bytes the test draws.

## Acceptance mapping

| criterion | test |
| --- | --- |
| A1 | `tests/unit/screen-build.test.mjs` |
| A2 | `tests/unit/screen-step.test.mjs` |
| A3 | `tests/unit/screen-no-placeholder.test.mjs` |
| A4 | `tests/unit/screen-arrangement.test.mjs` |
| A5 | `tests/unit/demo-page.test.mjs` (extended) |

## Risks

- **The wrapper for the old shape can hide a regression.** T-003's and T-007's tests pass `{ map, ownership, turn }`;
  a wrapper that invents a state would let the new path rot untested. Mitigation: the new tests call the new path
  directly, and the wrapper is one function with its own test asserting it produces the same bytes as before.
- **A step mutates, so "the same bytes twice" needs the same starting state.** D-002 pins what is compared: the
  state before the commands, not the state after the first draw.
- **The card can lose information the design asks for.** Removing manpower and stability is a visible change to
  the design document's card; D-003 records why and what replaces them, and the reviewer should weigh it.
- **A4 at two viewports is where T-007 lost four rounds.** The plan asserts per panel from the first commit
  rather than adding it at the end.

## The churn, decided rather than inherited

D-009 leaves T-014 the siege rule: two nations trade the same frontier tiles for ever because nothing rewards
holding ground over taking it (seed 7, 276/124 held from step 75 to 200 while 1,235 tiles change hands). The
owner ruled on 2026-12-07 at 14:45 that **a match not decided within the step limit ends as a draw** - his own
third ending, the peace vote - and that no rule changes in this task (D-004).

So this plan carries three things and refuses a fourth:

- `runMatch` reports the draw with its reason and the ground each nation held, instead of `result: null`, so a
  caller cannot mistake a stalemate for a match still running.
- The screen draws that ending as a draw, naming the reason, and never colours a nation as the winner of a
  frontier that did not move.
- The selected tile's panel draws the attacker's and defender's power from `powerOf` and whether the force is
  too large for the supply that feeds it, so a failing attack explains itself; FORTIFY and SUPPLY issue the
  commands that hold ground and raise a resolvable force; and a cornered AI surrenders under `cannotRecover`,
  so the player is never left pressing next-turn against an opponent that cannot come back.
- It does **not** change the rules. The siege/attrition idea that would break a real stalemate goes to RUN-003
  with the measured case and the probe that reproduces it, because a screen is the wrong place to change what
  the game is.
