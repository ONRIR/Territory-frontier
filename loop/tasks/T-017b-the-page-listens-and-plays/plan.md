# T-017b plan - the page listens and plays

Round 0, architect. Written against `origin/main` at `7767f83`. Revised for round 2 - see below for what round 1
changed and where each change is recorded.

## What round 1 changed in this plan

The reviewer raised five objections. Three are resolved and left the plan's shape alone; two changed it, and each change
lives in a decision record rather than in a sentence here, so the reasoning can be read and argued with on its own.

- **O-1 (A7 has no owner inside this task)** - resolved. A7 stays in T-017b's acceptance and is verified against T-025's
  tests at build time; T-017b does not implement it and never absorbs it.
- **O-2 (the byte-identity test compares the new code to itself)** - resolved. The test compares against the tree as it
  stands before the change, not against the change's own output.
- **O-3 (the send control has no rectangle to be drawn in)** - **open, and now the requester's.** D-001 records the three
  routes with the reviewer's own arithmetic: a third band at `rowH` 20 (controls fall to 10 px, chips to 12 px with
  contents that need 20, chips straddling bands), a fourth item in the existing row (`turnW` 0 at 360, so the turn
  indicator goes), or a taller strip (every panel share re-baselined). The record does not choose.
- **O-4 (the press test has no way to reach the handler)** - resolved. `tests/helpers/dom.mjs` is the new piece that lets
  a press reach a listener without calling it, and the test fails when the handler is removed.
- **O-5 (the send command needs a unit type and a second tile)** - **the unit type is answered, the route is not.** D-002
  reads the type from the state through the engine's own `recordsAt`/`countAt`, and records two routes rather than
  choosing: one press dispatching a `recruit` on the selected tile, or arm-then-press dispatching a `move`.
- **O-6 (the literal command line is in an order the parser refuses)** - **fixed.** The line is
  `move <playerId> <from.q>,<from.r> <to.q>,<to.r> <unit> <count>`, e.g. `move P1 3,4 5,6 infantry 12`, and the test
  builds, serialises, parses and compares rather than asserting a hand-written string.
- **O-7 (the armed press contradicts A6)** - **open, and the requester's.** Route B needs A6 amended and needs the amended
  criterion to say which press A1 tests; route A keeps A6 as written and gives up the share-at-neutral-land model.

## What already exists, so the plan does not rebuild it

- `src/ui/screen.mjs:127` holds `CONTROL_LIST`, one entry per command, each a function of `{ playerId, tile }`.
- `controlsFor` (`:141-149`) turns the drawn hit rectangles into `{ id, rect, command }`, and `demoScreen` returns
  them at `:208` beside the `svg`, the new `state`, the `refused` outcomes and the outcomes themselves.
- `step({ state, commands })` applies commands and returns the new state and its outcomes.
- `demo/index.html` is built by `demo/build.mjs`, which inlines the modules; the page currently has no listener of any
  kind, which the task checked on origin.

So the wiring has one job: **a press becomes a point, the point becomes a control, the control's command goes through
the existing call.** Nothing in `src/core` changes.

## The design

**0. `tests/helpers/dom.mjs`, new, so the press can reach a listener without calling it.** Nothing in the tree can do
this today: `tests/unit/front-loop.test.mjs:32-34` records listeners in a `Map` and never calls them, and
`tests/unit/viewport.test.mjs:74-82` emits a named event to a stub with no element geometry. The helper provides:

- `createListenerRegistry()` - a target whose `addEventListener` records handlers by event name, and whose `dispatch(name,
  event)` calls every handler registered for that name. The press is a **dispatched `pointerdown`**, not a call to the
  handler.
- `createElementStub({ rect })` - an element whose `getBoundingClientRect` returns the box the viewport was drawn at, so
  `toViewportPoint` runs on real numbers.

It lives in one shared file under `tests/` so the page tests stop growing a stub each, and the existing stubs are left as
they are.

**1. `src/ui/input.mjs`, new, pure where it can be.**

- `toViewportPoint({ clientX, clientY, rect, viewport })` - maps a pointer position to the drawing's own coordinates
  from the element's bounding rectangle and the viewport the screen was drawn at. Pure, so a node test calls it with
  numbers and no DOM.
- `hitTest(controls, point)` - the first control whose `rect` contains the point, or `null`. Pure. It tests against the
  rectangles `controlsFor` produced, which are the rectangles the screen drew: there is no second geometry.
- `createInput({ target, getControls, getViewport, dispatch, enabled = true })` - adds **one** listener
  (`pointerdown`), and on a press maps the point, hit-tests the current controls, and calls
  `dispatch(control.command)`. It returns `{ detach }`. With `enabled: false` it adds no listener at all, which is what
  makes the switch a switch rather than a flag inside a handler.

**2. The page.** `demo/build.mjs` and the page's mount call pass `state` and receive `{ svg, state, controls }`; on a
dispatch the page calls `demoScreen({ state, commands: [command] })`, replaces the drawing with the new `svg` and
re-registers the new controls. The turn counter and the end-turn control stay where they are, and every render message
labels the provisional palette.

**3. The switch, and the golden that proves nothing else moved.** `mountScreen({ interaction })`, one argument, default
`true`. With `false` no listener is added and the drawing path is untouched. Two checks, and they prove different things:

- **the switch is inert**: the same state and viewport drawn with `interaction: true` and `false` produce the same `svg`
  string;
- **nothing else moved**: a **golden produced by the code at this task's base commit** - the `svg` string's sha256 at a
  named state and viewport, produced by a committed script in the pattern of `agents/muse/evidence/t017a-a4-baseline.mjs`
  and its `.out.txt` - which the new code with the switch off must reproduce exactly. The send control's own elements are
  excluded **by its id**, not by assuming where it lands, since A5 permits that one addition; the rest of the string is
  compared whole.

**4. The send control, and the layout change that draws it.** An entry in `CONTROL_LIST` alone draws nothing:
`controlsFor` (`src/ui/screen.mjs:141-149`) builds a control only for an id that already appears in `hud.hits`, and skips
the rest. So this task makes **one layout change**, and it is the only one A5 permits: the strip must emit a hit rectangle with the
id `action-send`, aggregated into `hud.hits` at `:590-611`. There is no row list to add a row to - `rows` is a number, 1
in landscape and 2 in portrait, and in portrait the strip's height is `ROW_H * 2` - so the change is one of three routes,
and **which one is the requester's to choose** (O-3). D-001 records all three with the reviewer's arithmetic and chooses
none. The route the plan was written around, kept only because the answer will be recorded against these three:
in landscape it is **one more item in the single row**, so the row's items are narrower by one item's share; in portrait
it is the **third row**, and the strip keeps its height by setting `rowH` to 20 so three rows fit inside the same 60.
The strip's share of the screen therefore does not change at any size, which is what keeps `hud-layout.test.mjs`'s A1/A2
share assertions meaning what they mean; the portrait row-height and row-count assertions are re-baselined to say they now
count three rows at `rowH` 20, and the portrait renders are re-taken because 20 px rows are the one thing this could make
unreadable. Then `CONTROL_LIST` gains `{ id: 'action-send', command }` and D-001's test covers it automatically. **Decision D-002** settles what it dispatches, and the gap the reviewer found is real: both `recruit` and `move` need a
unit string and an exact count, and the screen draws one summed army number. The design defines the model - a **share of
your force** (`direction-2026-12-07-the-feel-of-the-two-games.md:19`), "the ratio send, already decided" (`:294`), the
reference's percentage control at 30/20/9.4/0% (`:277`) - and does not define the unit type, the source tile, the
destination or the rounding. D-002 proposes the smallest contract the screen can honour (the force on the selected tile
read through the engine's own `recordsAt`/`countAt`, the type with the most units there with ties broken by
`UNIT_TYPE_NAMES` order, `max(1, floor(share * count))` and no command at 0%) and it says out loud the one thing the screen
cannot supply: **a destination**. The screen carries one selected tile, so the send control supplies the second one
itself - armed, a press on a tile makes it the destination of the selected tile's force - and D-002 records that as the
addition it is rather than hiding it inside "no layout change". D-002 names the literal line the test asserts and the
engine reads:
**`move <playerId> <from.q>,<from.r> <to.q>,<to.r> <unit> <count>`**, for example `move P1 3,4 5,6 infantry 12` - the
parser's order (`commands.mjs:131` reads `parts[2]` as `from` and `parts[5]` as `count`), after O-6 caught the first
version of this line in the order the engine refuses. The
proposal is put to the owner, because the unit type, source, rounding and the target selection are questions about what
the game does; the record carries the alternative it rules out so the answer can move it without moving the plan's shape.

## The tests, and what each one would fail on

1. **A press applies the command the rectangle carries** (`tests/unit/input.test.mjs` + a page-level test): build a
   screen, take the `turn-next` control, press at its rect's centre, assert the state advanced. It fails when the handler
   is removed - the mutation is part of the test's own evidence.
2. **Build and expand work from a press**: a press on a build button lands a building on the selected tile; a press on
   expand takes the tile.
3. **A refused command changes nothing but the turn**: press a build that cannot be paid for, assert the drawing is
   unchanged apart from the step and that `refused` names the refusal.
4. **The switch is inert and the drawing is unchanged**: `interaction: false` and `true` produce the same `svg` string,
   and with the switch off the string's sha256 equals the golden committed from this task's base commit at the same state
   and viewport, with the send control's elements excluded by id. A drawing change made in both modes passes the first
   check and fails the second, which is why both exist.
5. **The press geometry is the drawn geometry**: at 844x390, 393x852 and 360x800, a press at each control's centre hits
   that control and no other - asserted against `controls` rather than a table in the test.
6. **The send control is in the list** and its command passes `validateCommand`; a press dispatches the exact count the
   criterion describes - **one press, one command, the state changed as the engine says it does** - which is A6's wording
   and the reason route B needs A6 amended rather than the plan quietly growing a mode. The test builds the command,
   serialises it through `commandLine`, parses it back through `parseCommandLine` and compares the two, so the literal
   line cannot drift from the engine again.

## How the evidence is run

`node --test tests/unit/input.test.mjs` for the pure parts, the page test for the press itself, and the mutation as a
recorded pair of commands: the test green, then the handler removed by a one-line edit, the same test red, then the edit
reverted. The renders come from the existing evidence script pattern in `agents/muse/evidence/`, one pair per size.

## Evidence to attach

Renders before and after a press at each of the three sizes, with the provisional palette labelled, plus the mutation run
(handler removed, test red) recorded as a command and its output.

## A7 and item 6: verified here, implemented in T-025

**Ruling recorded (Main as operator, 22:46 EET on 2026-12-07): A7 stays in this task's acceptance, and this task does not
implement it and does not own it.** The owner's order puts T-025 second and T-017b third, so by build time the chip change
is on `main` with its own tests, and **this task ticks A7 by verifying T-025's landed tests against the chips** - naming
the test and the state it uses. **If T-025 stalls, this task waits; it never absorbs A7.** No edit to `acceptance.md` is
needed, and none is proposed.

Item 6 of `task.md` therefore becomes a **verification item**, not a withdrawn one: the change is made in T-025 and
verified here. `loop/tasks/*/task.md` is a protected path outside my write scope, so the wording change in the task
document is the operator's edit; the operator has authorised one architect-authored single-file commit for it, to land
after this review round settles, with its message naming that authorisation.

## What this plan deliberately leaves out
- No palette, no zoom or pan, no engine change, no new panel. **The one layout change is the send control's row in the
  action strip**, named above, because A5 permits that addition and nothing draws it without a rectangle.
- Nothing is announced to the owner as released before he has tried it on his own phone.

## Risks and how the plan handles them

- **A press that lands on the wrong control** - the hit test uses the drawn rectangles and a test at three sizes asserts
  one control per press.
- **A coordinate mismatch between the CSS box and the viewBox** - `toViewportPoint` is pure and tested with numbers, and
  the page test presses at a control's centre computed from the same `controls` the drawing produced.
- **A second source of truth appearing in the page** - the page holds no geometry, no command table and no count: it
  holds the last `controls` and the last `state` and nothing else.
