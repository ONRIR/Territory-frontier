# T-017b plan - the page listens and plays

Round 0, architect. Written against `origin/main` at `7767f83`. Revised for round 2, and for round 3 when the three
open decisions were made - see below for what each round changed and where the change is recorded.

## What round 1 changed in this plan

The reviewer raised seven objections across rounds 1 and 2. Four are resolved and left the plan's shape alone; three
changed it, and each change lives in a decision record rather than in a sentence here, so the reasoning can be read and
argued with on its own. The three that were still open at the end of round 2 are marked below as decided, with the
decision record that carries the call.

- **O-1 (A7 has no owner inside this task)** - resolved. A7 stays in T-017b's acceptance and is verified against T-025's
  tests at build time; T-017b does not implement it and never absorbs it.
- **O-2 (the byte-identity test compares the new code to itself)** - resolved. The test compares against the tree as it
  stands before the change, not against the change's own output.
- **O-3 (the send control has no rectangle to be drawn in)** - **decided: the taller strip** (D-001, Main's call at 02:23
  on 2026-12-08 under the requester's "انجز"). The strip grows by one row at `rowH` 30, so research, diplomacy, more and
  the six chips keep the size they have; the third band in portrait and the second in landscape is the send control's, and
  the panels below lose 30 pixels with the share assertions re-baselined to 0.154 in landscape and `ROW_H * 3` in
  portrait. The other two routes were rejected on the reviewer's own arithmetic: a third band at `rowH` 20 leaves the
  controls at 10 pixels against contents that need 20, and a fourth item in the existing row clamps `turnW` to 0 at 360,
  which takes the turn indicator out of the page.
- **O-4 (the press test has no way to reach the handler)** - resolved. `tests/helpers/dom.mjs` is the new piece that lets
  a press reach a listener without calling it, and the test fails when the handler is removed.
- **O-5 (the send command needs a unit type and a second tile)** - **decided: a `recruit` on the selected tile** (D-002).
  The type is the one with the most units there, read through the engine's own `recordsAt`/`countAt`, and the count is
  that type's whole count on the tile, so the press sends an exact count the engine already takes and already refuses
  correctly. No unit-type table in `src/ui`, no hard-coded type, no second tile.
- **O-6 (the literal command line is in an order the parser refuses)** - **fixed.** The `move` line that stood here is
  `move <playerId> <from.q>,<from.r> <to.q>,<to.r> <unit> <count>`, e.g. `move P1 3,4 5,6 infantry 12`, and the line this
  task now dispatches is the `recruit` one in step 4; both are in the parser's order, and the test builds, serialises,
  parses and compares rather than asserting a hand-written string.
- **O-7 (the armed press contradicts A6)** - **decided: one press sends, no arming** (D-002, Main's call). A6 stands as
  written, the sending press is on the control and on the path A1 tests, and the share-at-neutral-land model is recorded
  as having no engine expression today: `expand` moves money and claims land without carrying force, and `move` needs a
  destination the screen does not have. It waits for the task that owns the feel of the two games.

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
- **nothing else moved**: a **golden produced by the code at this task's base commit** - the `svg` string at a named
  state and viewport, produced by a committed script in the pattern of `agents/muse/evidence/t017a-a4-baseline.mjs` and
  its `.out.txt` - compared against the new code with the switch off. It is not a byte-for-byte match: A3 as amended by
  Main requires an **exact, named diff**, which is the send control's own elements plus the strip's height, the rail's
  height, the rail's and the leaderboard's y and the map frame, and the test fails on anything else. That is what makes
  the check able to tell the permitted layout change from a leaked drawing change, which a byte-for-byte rule could not.

**4. The send control, and the layout change that draws it.** An entry in `CONTROL_LIST` alone draws nothing:
`controlsFor` (`src/ui/screen.mjs:141-149`) builds a control only for an id that already appears in `hud.hits`, and skips
the rest. So this task makes **one layout change**, and it is the only one A5 permits: the strip emits a hit rectangle with
the id `action-send`, aggregated into `hud.hits` at `:590-611`.

**The route is D-001's, and it is the taller strip.** There is no row list to add a row to: `rows` is a number, and in
portrait the strip's height is `ROW_H * 2` while in landscape it is the share `px(SHARES.strip * vh)` with `strip` 0.077.
So the strip grows by exactly one row at **`rowH` 30 in every band**, and the send control gets that row to itself: in
portrait `rows` becomes 3 and the strip's height `ROW_H * 3` = 90, in landscape the share becomes **0.154** so two rows of
30 fit, and the second band is the send control's. Nothing that exists today shrinks - `controlH` stays 20 for research,
diplomacy and more, and the chips keep their 22 pixels, which is what `chipBoxes` needs - and the price is 30 pixels taken
from the panels below in each orientation, with the share assertions re-baselined and the renders re-taken. Then
`CONTROL_LIST` gains `{ id: 'action-send', command }` and D-001's test covers it automatically.

**What the press dispatches is D-002's: one `recruit` on the selected tile, on the same press.** No mode and no second
press, because A6 says a press on the control sends and the spec describes no arming step. The unit is the type with the
most units on the selected tile, read from the state through the engine's own `recordsAt`/`countAt`, ties broken by
`UNIT_TYPE_NAMES` order; the count is that type's whole count on the tile, and on an empty tile the tie-break runs over
`UNIT_TYPE_NAMES` so the line is `recruit <playerId> <q>,<r> infantry 1` - because the design states no ratio for our game
and 100% is what a player means by sending a position. The literal line the test asserts and the engine
reads is **`recruit <playerId> <tile.q>,<tile.r> <unit> <count>`** - for example `recruit P1 3,4 infantry 12` - which is
`commands.mjs:98`'s format in the order `parseCommandLine` reads it at `:128-129`; the test builds the command, serialises it
through `commandLine`, parses it back and compares the two, after O-6 caught the first version of this line in an order the
engine refuses. **The design's share-at-neutral-land model is recorded as having no engine expression today** - `expand`
takes no count and moves no force, `move` needs a destination the screen does not have - and it waits for the task that
owns the feel of the two games rather than being faked here. D-002 records the 100% assumption in the open, so the
requester can overrule it without the plan's shape moving.

## The tests, and what each one would fail on

1. **A press applies the command the rectangle carries** (`tests/unit/input.test.mjs` + a page-level test): build a
   screen, take the `turn-next` control, press at its rect's centre, assert the state advanced. It fails when the handler
   is removed - the mutation is part of the test's own evidence.
2. **Build and expand work from a press**: a press on a build button lands a building on the selected tile; a press on
   expand takes the tile.
3. **A refused command changes nothing but the turn**: press a build that cannot be paid for, assert the drawing is
   unchanged apart from the step and that `refused` names the refusal.
4. **The switch is inert, and the drawing differs from the base commit only where A3 now says it may**: with
   `interaction: false` and `true` the same state and viewport produce the same `svg` string, and with the switch off the
   drawing differs from the base-commit golden in **exactly five named fields and the send control's own elements** - the
   strip's height, the rail's height, the rail's and the leaderboard's y, and the map frame - and the test fails on
   anything else. The named diff is A3 as Main amended it at 02:36 on 2026-12-08 on the reviewer's O-8 wording; a
   byte-for-byte rule cannot hold once the strip is taller, and a rule that excludes only the send control's elements
   cannot tell the permitted layout change from a leaked one.
5. **The press geometry is the drawn geometry**: at 844x390, 393x852 and 360x800, a press at each control's centre hits
   that control and no other - asserted against `controls` rather than a table in the test.
6. **The send control is in the list** and its command passes `validateCommand`; **one press dispatches one `recruit`**
   carrying the exact count D-002 fixes, and the state changes as the engine says it does. It presses **twice**: once on a
   tile holding a force, where the line is `recruit <playerId> <q>,<r> <majorityType> <thatType'sCount>`, and once on an
   empty tile, where the tie-break over `UNIT_TYPE_NAMES` makes it `recruit <playerId> <q>,<r> infantry 1` - the press a
   fresh demo state offers first, because the selected tile falls back to an owned tile that need hold no force. The test builds the command,
   serialises it through `commandLine`, parses it back through `parseCommandLine` and compares the two, so the literal
   line cannot drift from the engine. It also presses on an unaffordable count and asserts the refusal the engine returns
   is drawn, because a control that sends an exact count can be refused and the page has to show it.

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

## Round 5 - the fix O-10 asks for

Main's decision on the round-4 escalation was CHANGES_REQUESTED on O-10 only, and this is the plan for it: nothing in
this task's earlier rounds is reopened, A2/A6/A7 are out of scope except where O-10 touches the refusal assertions, and
A7 stays T-025's.

**What is built.** A press the rules refuse has to say why on the page. The step already returns the refusal
(`demoScreen(...).refused`, `outcomes[].ok === false` with a `reason`), and the page already paints what the step
returns; what was missing was a surface. The plan uses the one the layout keeps for news:

1. `buildSnapshot` takes a `notice` and, when present, writes it into the toast's two text slots in place of `TURN n`
   and `n NATIONS IN PLAY`. Same box, same sizes, nothing moved.
2. `drawState` passes a `notice` through to the snapshot.
3. `demoScreen` turns the step's first refusal into `{ title: 'REFUSED', detail: reason }`. No command, no refusal, no
   notice: the initial drawing is byte-identical, which is why A3's golden and its named diff are untouched.
4. `viewport.mjs`'s `press` needs no behaviour change - it already sends the command through `demoScreen` and paints
   the result - and its comment now says the outcomes it returns are drawn too.

**What each test would fail on.**

- A2's refused build, through a dispatched `pointerdown` on `build-city` at 844x390 with a ledger holding nothing: the
  toast band's lines must contain `REFUSED` and must contain the engine's own reason, taken from `demoScreen` on a
  second state built the same way (`step` advances in place, so one state cannot be both pressed and probed). It fails
  if the refusal is not drawn, if the drawn reason is a string the page invented, or if the press does not reach the
  listener.
- A6's refused send, the same way: two infantry on the tile, a ledger that holds nothing, the send control's own
  command, the drawn reason.
- The notice is transient: after the refusal, a press on the turn control puts `TURN n` back in the band. It fails if a
  refusal sticks to the page's only news surface.
- `tests/unit/screen-build.test.mjs`'s reading of A1 changes on purpose, and this is the one assertion the round
  rewrites: T-016's O-13 asserted "a refused command moves nothing but the turn", which O-10 makes untrue. It now names
  the diff the way A3's golden does - outside the toast band, with the printed turns blanked, the drawing before and
  after a refused press is byte-identical; the toast band is the only other difference and carries `REFUSED` and the
  engine's reason; the count of printed turns drops by exactly one, the toast's own.

**What proves the tests have teeth.** Two mutations, run at this round's tip and recorded in
`agents/muse/evidence/t017b-o10-mutations.out.txt`: the `pointerdown` listener removed from `src/ui/input.mjs` turns
eight of the eleven press tests red; the panel palette hex changed from `#101a22` to `#ff00ff` turns the A3 golden test
red. The record states that `tests/unit/palette.test.mjs` stays green under the palette mutation, because that file
checks that colours come from one place rather than pinning their values.

**What must not move.** A3's golden: 170671 bytes, fnv `c2cda733749c2b83`, the base-geometry drawing identical to it,
the toast group identical, and the shipped drawing still differing only in the strip, the rail and the leaderboard.
