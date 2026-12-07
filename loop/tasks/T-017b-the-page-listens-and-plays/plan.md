# T-017b plan - the page listens and plays

Round 0, architect. Written against `origin/main` at `7767f83`.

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

**3. The switch.** `mountScreen({ interaction })`, one argument, default `true`. With `false` no listener is added and the
drawing path is untouched, so the bytes are identical - asserted by drawing the same state at the same viewport with the
switch on and off and comparing the strings.

**4. The send control.** One entry added to `CONTROL_LIST`: `{ id: 'action-send', command }`, so it is drawn from the same
list as every other control and D-001's test (every control's command is one `validateCommand` accepts) covers it
automatically. Its command is built by the same function that produces the army panel's numbers, so the count it sends
is the count the panel shows - one source for the number, which is the rule the study's section 4-0 states for the engine
and applies here to the page. `recruit` for the selected unit type; `move` to the selected tile when the selection is a
target. Which of the two a press means is decided by the selection the screen already draws, not by a second state in the
page.

## The tests, and what each one would fail on

1. **A press applies the command the rectangle carries** (`tests/unit/input.test.mjs` + a page-level test): build a
   screen, take the `turn-next` control, press at its rect's centre, assert the state advanced. It fails when the handler
   is removed - the mutation is part of the test's own evidence.
2. **Build and expand work from a press**: a press on a build button lands a building on the selected tile; a press on
   expand takes the tile.
3. **A refused command changes nothing but the turn**: press a build that cannot be paid for, assert the drawing is
   unchanged apart from the step and that `refused` names the refusal.
4. **The switch is byte-identical**: the same state and viewport drawn with `interaction: false` and `true` produce the
   same `svg` string.
5. **The press geometry is the drawn geometry**: at 844x390, 393x852 and 360x800, a press at each control's centre hits
   that control and no other - asserted against `controls` rather than a table in the test.
6. **The send control is in the list** and its command passes `validateCommand`; a press dispatches an exact count equal
   to the panel's number.

## How the evidence is run

`node --test tests/unit/input.test.mjs` for the pure parts, the page test for the press itself, and the mutation as a
recorded pair of commands: the test green, then the handler removed by a one-line edit, the same test red, then the edit
reverted. The renders come from the existing evidence script pattern in `agents/muse/evidence/`, one pair per size.

## Evidence to attach

Renders before and after a press at each of the three sizes, with the provisional palette labelled, plus the mutation run
(handler removed, test red) recorded as a command and its output.

## What this plan deliberately leaves out

- **Item 6 of the task document** - the chips telling the truth about the resources - is **not in this plan**: T-025 owns
  that change and owns its acceptance criteria, and building it in both places would create two versions of the same
  row. `loop/tasks/*/task.md` is a protected path outside my write scope, so **the removal of item 6 from the task
  document is the operator's edit**, not mine; this plan records the exclusion so the two documents cannot disagree.
- No palette, no layout change, no zoom or pan, no engine change, no new panel beyond the send control.
- Nothing is announced to the owner as released before he has tried it on his own phone.

## Risks and how the plan handles them

- **A press that lands on the wrong control** - the hit test uses the drawn rectangles and a test at three sizes asserts
  one control per press.
- **A coordinate mismatch between the CSS box and the viewBox** - `toViewportPoint` is pure and tested with numbers, and
  the page test presses at a control's centre computed from the same `controls` the drawing produced.
- **A second source of truth appearing in the page** - the page holds no geometry, no command table and no count: it
  holds the last `controls` and the last `state` and nothing else.
