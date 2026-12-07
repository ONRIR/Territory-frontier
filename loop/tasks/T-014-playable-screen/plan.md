# T-014 - The playable screen: the controls command, and the panels show real state

Revision 3, 2026-12-07. Architect: Muse.

## What revision 3 changes, and where each answer lives

R-0 rejected revision 2 with six major objections and one minor. Each one is answered in the paragraph it
names, and the answer is a fact about the code or a mechanism the tests can drive, not a rewording.

| objection | what revision 3 does about it | where |
| --- | --- | --- |
| O-1 FORTIFY and SUPPLY are not command types | both controls stay inert and out of scope; the churn answer rests on the power panel, the draw ending and the surrender | "The churn" here, D-004 section 2 |
| O-2 the draw ending has no criterion | A6 exists now (the owner's words, `acceptance.md`) and has its own test file and mutation | test plan A6, mapping table |
| O-3 the removal breaks a test the plan called unchanged | `hud-content.test.mjs` A6 is the test that changes, with the fields it asserts named; the "same bytes" promise for the wrapper is dropped; D-003 quotes the code's formula | "Risks", D-003, test plan A1 |
| O-4 A2's treasury text does not exist | the strip's money chip becomes the treasury, reading `state.ledger.balanceOf(playerId)` (D-005), and A2 asserts the delta the settlement reported | D-005, test plan A2 |
| O-5 A3's five numbers are not the drawn set | every drawn number on the card and the strip is enumerated with the state field it comes from - seventeen of them - and the test asserts the set | test plan A3 |
| O-6 A5 has no mechanism | the page inlines the engine modules, named in dependency order (D-006), and `demo-page.test.mjs:35` asserts the new call | D-006, test plan A5 |
| O-7 the board's candidate exists in no ref | fixed on main before this revision: the board names `4281081`, the commit the reviewer read | `loop/state/board.json` |

## What this task is, in one paragraph

T-003 drew the HUD and T-007 gave it a portrait layout, but the screen is still a picture: its numbers come
from `src/ui/snapshot.mjs`'s own table, two of them are marked PLACEHOLDER, and nothing the player can press
reaches the engine. T-014 makes the screen the game's face. A press becomes a command the engine validates, a
step advances the world by exactly one tick, and every number drawn traces to the state the screen was given.

## What exists now, read rather than assumed

- `src/ui/screen.mjs` exports `DEMO`, `demoWorld(config)` and `demoScreen({ map, ownership, turn, viewport })`.
  It builds a snapshot, fits the camera, lays out the HUD, builds the scene and the overlay, and draws. It takes
  a map and an ownership, not a state, so it has no treasury, no units, no tax level and no buildings to read.
- `src/ui/snapshot.mjs` derives the strip and the card from the tiles a player owns. `resourcesFor` (:105-120)
  returns the six chips, each with a `value` and a `delta`; the money chip is `totals.resource`, the sum of the
  owned tiles' resource field, and no drawn field reads the ledger. `selectedFor` (:138-149) is the card:
  `id`, `name`, `color`, `population`, `incomePerTurn`, `manpower` (population / 4, PLACEHOLDER at :142) and
  `stability` (`50 + Math.min(20, floor(totals.tiles / 5))`, PLACEHOLDER at :144).
- `src/ui/layout.mjs:346` and `src/ui/draw.mjs:193-199` carry the same four card field ids, so the card's
  fields are changed in three files, not one.
- `src/ui/draw.mjs` exports `drawHud({ hud, snapshot, mapScene })` and `drawScreen({ hud, snapshot, mapScene, overlay })`.
  Every panel and every hit rectangle exists there; T-014 gives the rectangles meaning rather than adding more.
- `src/core/commands.mjs:12` is `COMMAND_TYPES = ['expand', 'build', 'upgrade', 'end-step', 'recruit', 'move']`,
  with `KEYS` (:14) and `COMMAND_TOKENS` (:24) carrying the same six. FORTIFY and SUPPLY are not among them.
- `src/core/simulation.mjs` exports `createState({ width, height, seed, players, budget })` and
  `step({ state, commands })`, which mutates the state, advances the tick by exactly one and returns
  `{ state, outcomes, tick }`. An `end-step` outcome carries `{ ok, idle, income, upkeep }` from `stepEconomy`,
  and `income` is already net of upkeep.
- `src/core/economy.mjs:348-350` credits gold to `state.ledger` and the other resources to `state.treasury`.
  `src/core/ledger.mjs` is where gold lives: `balanceOf(playerId)`.
- `src/core/match.mjs` exports `runMatch({ seed, steps, setup })`, which returns `{ state, steps, result, refusals, log }`
  with `result: null` when nothing decided; `decided(state)` returns `{ winner, reason }` or `null`.
- `demo/build.mjs:18-35` is `PAGE_MODULES`, seventeen drawing modules in dependency order, with no engine module
  among them. The build strips imports and concatenates the modules in list order.
- `tests/unit/hud-content.test.mjs:136-192` A6 calls `buildSnapshot` and `drawHud` directly, asserts the card's
  four value fields with manpower and stability among them, and its negative case removes the stability value.
- `tests/unit/demo-page.test.mjs:35` asserts the page contains `demoScreen(demoWorld(DEMO))`.

So the gap is exact: the screen has no `state`, the controls have no commands, and the page has no engine.

## Approach

1. **`demoScreen` takes the state and the commands** (D-002). Its signature becomes
   `demoScreen({ state, commands = [], selected = null, viewport = DEMO.viewport, result = null })` and it
   returns `{ svg, state, controls, refused }`. `result` is the ending `runMatch` reported, drawn when there is
   one; it is not stored on the state, because the ending is the harness's and the state is the engine's.
2. **A control is a hit rectangle plus a command, and both are data** (D-001). `controls` is a list of
   `{ id, rect, command }` built by the same code that draws the rectangle.
3. **The three commands the task names.** Build issues `{ type: 'build', playerId, tile, building, level: 1 }`
   for the building id its button carries; the action bar's expand issues `{ type: 'expand', playerId, tile }`;
   the next-turn control issues `{ type: 'end-step', playerId }`. The action bar's other four controls are drawn
   and carry no command - `controls` is built from a list of the three, so an inert control cannot silently
   acquire one (O-1).
4. **The snapshot reads the state.** `buildSnapshot` takes `{ state, selectedId }` and keeps the old
   `{ map, ownership, turn, selectedId }` shape working for the tests that call it directly. The card's two
   PLACEHOLDER fields are replaced by the nation's army and its upkeep (D-003), and the strip's money chip
   becomes the treasury (D-005).
5. **The page inlines the engine** (D-006): `PAGE_MODULES` grows to the twenty-four modules the state needs, in
   dependency order, and the page calls `demoScreen({ state: demoState(DEMO) })`.
6. **`runMatch` reports a draw** (D-004): at the step limit with nothing decided it returns
   `{ winner: null, reason: 'draw at the step limit', ground: { p1: n, p2: n } }` instead of `null`, so a caller
   cannot mistake a stalemate for a match still running.

## Decisions a reviewer could dispute

- **D-001 - the control table is data, drawn and dispatched from one source.**
- **D-002 - `demoScreen` takes a state and returns the one it stepped**, and what "the same bytes" compares.
- **D-003 - manpower and stability are removed, not faked**; army and upkeep replace them, and the stability
  formula is quoted as the code has it.
- **D-004 - the churn: what the screen owes the player, and what it does not decide.** Corrected in revision 3:
  FORTIFY and SUPPLY stay inert, because they are not command types.
- **D-005 - the strip's money chip is the treasury.** Why gold is the ledger's balance and not the tiles'
  resource sum, and what that costs.
- **D-006 - the page inlines the engine, in dependency order.** The twenty-four modules and why the order
  matters to a build that strips imports.

## Test plan, criterion by criterion

- **A1** `tests/unit/screen-build.test.mjs`. Build a state with money, select a tile, issue the build control's
  own command through the same path the page uses, and assert: the engine accepted it, the building exists in
  the state, the card's `<text>` carries the building's name from `src/core/buildings.mjs`, and the same call on
  a state without the money is refused with the drawn bytes identical to the call before it. Mutation: remove
  the affordability branch and the byte-identity assertion fails. This is the test the old-shape wrapper is
  measured by; the wrapper is one function and is not claimed to produce "the same bytes as before", because
  the card's fields change (O-3).
- **A2** `tests/unit/screen-step.test.mjs`. One `end-step` and one `step`. Assert the tick rose by exactly one,
  the strip's turn text reads the new number, and the money chip's drawn value after the step equals its value
  before plus `outcome.income.gold` from the settlement that step reported - income already net of upkeep, so
  the assertion is the delta the economy computed, not a number the test recomputes (O-4). Mutation: draw the
  chip from the state before the step, or credit the income without the upkeep, and the assertion fails.
- **A3** `tests/unit/screen-no-placeholder.test.mjs`. Two halves. First, a scan of the drawn SVG for the string
  `PLACEHOLDER`: none may appear. Second, every number the card and the strip draw, enumerated with the state
  field it comes from, asserted as a set against values the test computes from the state itself - never from the
  snapshot's table (O-5):

  | drawn number | where | state field |
  | --- | --- | --- |
  | population value | strip chip `population` | sum of `population` over the tiles `ownership` gives the nation |
  | population delta | strip chip `population` | `floor(population / 20)` |
  | money value | strip chip `money` | `state.ledger.balanceOf(playerId)` (D-005) |
  | money delta | strip chip `money` | `floor(sum of the owned tiles' resource / 10)` |
  | power value | strip chip `power` | count of owned mountains and forest |
  | power delta | strip chip `power` | count of owned mountains |
  | tanks value | strip chip `tanks` | `floor(population / 2500)` |
  | tanks delta | strip chip `tanks` | `floor(population / 20000)` |
  | ships value | strip chip `ships` | count of owned tiles touching water |
  | ships delta | strip chip `ships` | the same count |
  | planes value | strip chip `planes` | `floor(sum of the owned mountains' resource / 2)` |
  | planes delta | strip chip `planes` | `floor(mountains / 2)` |
  | turn | strip turn text | `state.tick` |
  | population | card `population` | sum of `population` over the owned tiles |
  | income per turn | card `incomePerTurn` | `floor(sum of the owned tiles' resource / 10)` |
  | army | card `army` | sum of `count` over the `state.units` records the nation owns |
  | upkeep | card `upkeep` | `nationUpkeep({ map, ownership, playerId, buildings, units }).upkeep.gold` |

  Seventeen drawn numbers, no more: the tax level is not drawn and is not asserted. Mutation: point one chip at
  another source (the money chip back at `totals.resource`) and the set assertion fails on that row.
- **A4** `tests/unit/screen-arrangement.test.mjs`. At 390x844 and 844x390, every box of every panel is inside its
  own panel, no two panels intersect, and every string the screen intends to draw appears as a `<text>` element
  with that content. T-007's O-1 is the reason this is per panel and not per viewport.
- **A5** `tests/unit/demo-page.test.mjs` (extended). `demo/build.mjs` regenerates `demo/index.html`; the test
  asserts the committed page is byte-identical to the build's output, contains no `<script` beyond its one inline
  module, no `src=`, no `href=` and no `fetch(`, that it inlines every module `PAGE_MODULES` names in that order,
  that the page's call is `demoScreen({ state: demoState(DEMO) })`, and that the bytes it draws equal the bytes
  the test draws from the same state. Mutation: drop one engine module from `PAGE_MODULES` and the build throws
  or the page's draw differs.
- **A6** `tests/unit/screen-ending.test.mjs` (new). `runMatch({ seed: 7, steps: 200 })` returns
  `{ winner: null, reason: 'draw at the step limit' }` with the ground each nation held, and the screen given
  that state and that result draws a text element that says it is a draw and no nation coloured as a winner.
  Mutation: return `{ winner: 'p1' }` from `runMatch` on a stalemate, or colour the leader on a drawn result,
  and the test fails.

## Acceptance mapping

| criterion | test |
| --- | --- |
| A1 | `tests/unit/screen-build.test.mjs` |
| A2 | `tests/unit/screen-step.test.mjs` |
| A3 | `tests/unit/screen-no-placeholder.test.mjs` |
| A4 | `tests/unit/screen-arrangement.test.mjs` |
| A5 | `tests/unit/demo-page.test.mjs` (extended) |
| A6 | `tests/unit/screen-ending.test.mjs` (new) |

## Risks

- **The old-shape wrapper can hide a regression.** T-003's, T-007's and the adversarial tests call
  `demoScreen({ ...demoWorld(DEMO), viewport })` and `buildSnapshot({ map, ownership, turn })`. The wrapper
  builds a minimal state from the map and the ownership and delegates, and the new tests call the new path
  directly, so the new path is never exercised only through the wrapper. The wrapper is not claimed to be
  byte-identical to the old screen: the card's fields change by D-003.
- **`hud-content.test.mjs` A6 is the test that changes** (O-3). It calls `buildSnapshot` and `drawHud` directly,
  so no wrapper reaches it. It asserts four value fields plus the name, and after D-003 those four are
  population, income per turn, army and upkeep, with their label and value pairs read from
  `snapshot.selected`; its negative case removes the army value instead of the stability value, because there
  is no stability field to remove. Every other assertion in that test - the build buttons, the action entries,
  the rail buttons, the twenty hit rectangles, the containment and intersection checks - is unchanged.
- **A step mutates, so "the same bytes twice" needs the same starting state.** D-002 pins what is compared.
- **The card loses information the design asks for.** Removing manpower and stability is a visible change to the
  design document's card; D-003 records why and what replaces them.
- **A4 at two viewports is where T-007 lost four rounds.** The plan asserts per panel from the first commit.
- **A5's module list is a build constraint.** A module that reads another's top-level value at load time must
  come after it; D-006 lists the order and the build throws on an import it cannot strip.

## The churn, decided rather than inherited

D-009 leaves T-014 the siege rule: two nations trade the same frontier tiles for ever because nothing rewards
holding ground over taking it (seed 7, 276/124 held from step 75 to 200 while 1,235 tiles change hands). This
task is the screen, so it does not change the rules. What it does is stop the screen lying about them:

1. **The selected tile's panel shows the numbers that explain a stuck attack** - the attacker's and defender's
   power from `powerOf`, and whether the force is larger than the supply that feeds it.
2. **A cornered AI surrenders** under `cannotRecover`, so the player is never left pressing next-turn against an
   opponent that cannot come back.
3. **A match that cannot be decided ends as a draw** (the owner's 14:45 ruling): `runMatch` reports it with its
   reason and the ground held, and the screen draws it as a draw and never colours a winner. That is A6.

**The action bar's FORTIFY and SUPPLY controls stay inert and out of scope** (O-1). They are not in
`COMMAND_TYPES`, so a plan that promised them commands promised something the engine does not have. Making them
act is two new command types in T-011's set, with their own decision, their own refusals and their own tests,
and it needs the owner's word; it cannot ride inside a task whose own scope says no rule changes here. The
siege/attrition rule that would end a real stalemate between two nations that can both still gain ground goes to
RUN-003 with the measured case and the probe that reproduces it.
