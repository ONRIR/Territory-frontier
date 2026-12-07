# T-017 - the screen fills the device: plan

**Revision 1.** Architect's plan turn. No code until the reviewer approves it.

## What the owner asked for

His words on the first render: "عاوزها تتدعم الطول والعرض, وتاخد ملء تلقائي حسب ابعاد الهاتف" - it should support
portrait and landscape, and fill automatically to the phone's dimensions.

## Understanding: what is missing is the page, not the layout

Measured before writing this plan, and the numbers are in `task.md`:

| viewport | orientation | map rectangle | map share of the viewport |
| --- | --- | --- | --- |
| 844x390 | landscape | 577x374 at (133, 8) | 65.6% |
| 393x852 | portrait | 377x244 at (8, 304) | 27.5% |
| 390x844 | portrait | 374x242 at (8, 301) | 27.5% |
| 360x800 | portrait | 344x223 at (8, 289) | 26.6% |

`layoutHud` already has both arrangements and puts every panel inside the viewport at every size the owner named. So
the arrangement is not the work. The page is:

- `demo/build.mjs`'s `pageScript` ends with `const { svg } = demoScreen({ state: demoState(DEMO) });`, which draws at
  `DEMO.viewport` = 844x390, once, and never asks the window how big it is.
- The page's own style block then stretches that drawing to the window: `#map svg { display: block; width: 100%;
  height: auto; }`. On a portrait phone that is a landscape drawing squeezed to the phone's width, text included, with
  the empty band the drawing was fitted to filling the rest of the screen.
- Nothing can currently fail for this. `tests/unit/demo-page.test.mjs` is 40 lines of byte-identity and string greps;
  it never executes the page, so a page that ignores its window passes it. That is why this plan puts the viewport
  logic in a module a node test can drive, rather than in the page's string where only a browser could reach it.

## Approach

1. **A new module, `src/ui/viewport.mjs`.**
   - `viewportOf(window)` returns `{ width, height }` from `window.innerWidth` and `window.innerHeight`, each rounded
     and floored at 1. Pure: no globals, no document, so a stub object in a test is the same call the page makes.
   - `mountScreen({ window, document, state, elementId = 'map' })` reads the viewport, draws through
     `demoScreen({ state, viewport })`, writes the returned `svg` into the element, and rebinds itself to the
     window's `resize` and `orientationchange` events. It returns `{ redraw, destroy, viewport }`, and `destroy`
     removes both listeners so a test can leave nothing behind.
   - A redraw is skipped when the viewport has not changed. A `resize` fires for reasons that do not change
     `innerWidth` or `innerHeight` (a scrollbar, a keyboard), and one redraw costs 42.9 ms and 216,174 bytes at
     393x852, measured on the current screen (`agents/muse/evidence/t021-share-and-clock.mjs`). Rebuilding that for a
     no-op resize is the one performance mistake available in this task.
2. **The page's tail** becomes two lines: `const screen = mountScreen({ window, document, state: demoState(DEMO) });`
   and `screen.redraw();`. `demo/build.mjs` gains `ui/viewport.mjs` in `PAGE_MODULES`, above `ui/screen.mjs`'s
   consumers as the list requires.
3. **The page's CSS stops scaling the drawing.** The svg carries its own width and height from the viewport, so the
   style becomes `#map { position: fixed; inset: 0; }` and `#map svg { display: block; }`. No `width: 100%`, no
   `height: auto`.
4. **The layout is expected to stay as it is.** If a size needs a portrait band adjustment to keep A3's floor, it is
   made inside `layoutHud`'s existing shares and recorded as a decision with the before and after numbers, not as a
   new arrangement.

## Decisions

- **D-001 - the layout is computed in CSS pixels.** `viewportOf` returns CSS pixels and the device pixel ratio is not
  an input to the layout. Sharpness is the browser's business; a layout that changed with the ratio would make every
  number in `acceptance.md` depend on the device, and the tests could not state them.
- **D-002 - the viewport logic lives in a module, and the page is a call into it.** The page is a string with an
  inline script and no DOM in the test process, so A1 and A5 can only be proved in node if the behaviour is a function
  a stub window can drive. The alternative, executing the page in a browser from the gate, would add a browser to the
  gate for one task.
- **D-003 - a redraw only when the viewport actually changed.** 42.9 ms and 216 KB per redraw, measured; a resize that
  changes nothing must not redraw.
- **D-004 - the svg's own size is the viewport's, and CSS does not scale it.** This is A1's sentence taken literally:
  the letterbox in the current page is a CSS rule, so the rule goes rather than being compensated for in the drawing.
- **D-005 - `resize` and `orientationchange` both bind, and the dedupe is on the viewport value.** Not every browser
  fires `orientationchange`, and both fire together where they do; comparing the new viewport to the last one makes
  the double event harmless.

## Test plan, by criterion

- **A1, the page draws at the viewport it was given.** A stub window at each of the three sizes, `mountScreen` with a
  stub element, and the drawn string's own `<svg width="393" height="852">` attributes asserted at each size. Fails on
  today's page, which draws 844x390 whatever the window is. The page's style block is also asserted not to carry
  `width: 100%` or `height: auto` on the svg, so a later edit cannot reintroduce the letterbox behind the module.
- **A2, every panel inside the screen at every size.** T-016's depth-aware panel machinery
  (`tests/adversarial/t016-panels-on-a-real-board.test.mjs`), run at each of the three sizes against the drawing the
  module produces: every panel inside the viewport, no two panels intersecting, and every rect, string and hit
  rectangle inside its own panel by identity, not by count.
- **A3, the map keeps a usable share.** `mapRect` area over viewport area from the layout the drawing used, at each
  size: at least 60% in landscape, at least 25% in each portrait size. Measured today at 65.6%, 27.5% and 26.6%, so the
  test pins a number that already holds and would catch a regression from any portrait band work.
- **A4, touch works at every size.** At each size, the build control's hit rectangle lies inside its panel, and its
  command builds on the selected tile; without the money the same control is refused and the screen is unchanged apart
  from the turn the step advances. This is T-014's A1 read at three sizes.
- **A5, automatic with no setting.** The stub drives a resize from 393x852 to 844x390 and back: the drawn width and
  height follow, the arrangement changes to the landscape one and back, and nothing is stored between the two states
  (no orientation key is written anywhere, and the second portrait draw is byte-identical to the first).

## The mutations the reviewer will run

Each of these must fail the test that owns it, and each names the test. **Revision 1.1 corrects two of them after
running them**: the wording of 1 and 5 below was wrong about *where* they bite, which the requester and the reviewer
caught, and a mutation that is claimed to bite and does not is worse than a shorter honest list.

1. `viewportOf` returns `DEMO.viewport` (844x390) instead of the window's size: A1 fails at **393x852 and 360x800**
   ("the drawing is 844 wide in a 393x852 window"), and **not at 844x390**, where the stub size equals the fixed size
   so the two readings agree. It also fails the O-2 test and A5. So "all three sizes" was wrong, and the mutation's
   value is exactly the two portrait sizes plus the scrollbar test.
2. `mountScreen` binds no listeners: A5 fails on the resize ("a rotation drew 0 times; it must draw once").
3. The dedupe is removed and every resize redraws: A5's draw count fails ("a rotation drew 2 times; it must draw once").
4. The page's style block keeps `height: auto` on the svg: A1's style assertion fails ("the page still lets CSS set the
   svg height, which is the letterbox").
5. **A panel is placed outside the viewport in `bandedPortraitPanels`** - the minimap shifted 40 px past the right edge:
   A2 fails at 393x852 and 360x800 and names the panel ("the minimap panel is drawn outside the viewport: x=293 y=657
   w=140 h=116 is not inside x=0 y=0 w=393 h=852"). Revision 1 said "a portrait band is widened", and that does **not**
   bite: `contentsFit` rejects the widened band, the layout falls back to T-003's arrangement, the drawing is unchanged
   and every test stays green - the reviewer tried the leaderboard width, the right column and the minimap height, all
   silent. Moving a panel is the mutation that reaches the assertion.

## What it costs, and when the renders arrive

- **The change**: one new module (`src/ui/viewport.mjs`), `demo/build.mjs` (the page's tail and the module list), one
  new test file, and one test file extended (the page test). No change to `layout.mjs` is planned; if one is needed it
  is D-006 with numbers.
- **The loop time**: T-014's measured plan-submission to DONE was 54 minutes, and its renders took 11 minutes after
  that. T-017 adds a module and a stub-window test and touches nothing that T-014 did not, so the estimate is **55 to
  70 minutes from plan approval to DONE, then about 11 minutes to the renders**: the three renders in the requester's
  hands roughly **70 to 80 minutes after the plan is approved**. If the reviewer rejects the plan or the round takes
  objections, each round adds its own time on top and the estimate is re-stated then.
- **The renders**: `google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars
  --force-device-scale-factor=2 --window-size=W,H --screenshot=... demo/index.html` at 393x852, 844x390 and 360x800,
  each inspected before it is sent, and sent as three separate images rather than a sheet.

## Risks

1. **The portrait margin is thin.** 26.6% at 360x800 against a 25% floor. A real phone's `innerHeight` is smaller than
   its nominal height once the browser's bars are drawn, so the size a phone reports is not the size the owner names.
   The test pins the criterion's size; if his device reports a smaller height, that number is reported to him rather
   than absorbed by moving the floor.
2. **The whole-map fit is what limits portrait.** A 24x18 board in a 393 wide viewport is width-limited, so the map
   cannot exceed roughly 0.65 of its width in height. A3's 25% is what a whole-map fit reaches; buying more would mean
   zooming or cropping, which is out of scope.
3. **The page test compares bytes.** `demo/index.html` is the build's output, so every change to the page comes through
   `demo/build.mjs`; a hand edit fails the existing test, which is the intended behaviour.
4. **Two events, one redraw.** Binding both `resize` and `orientationchange` without the dedupe would redraw twice on a
   rotation; D-005 is the answer and A5's redraw count is the proof.

## Acceptance mapping

| criterion | the test that proves it | what fails without the work |
| --- | --- | --- |
| A1 | stub window at three sizes, svg attributes and the page's style block | today's page draws 844x390 at every size |
| A2 | T-016's depth machinery at three sizes | a panel or a rect outside its panel at one size |
| A3 | `mapRect` / viewport area at three sizes | a regression from any portrait band change |
| A4 | the build control's hit rect and its command at three sizes | a control that only works at 844x390 |
| A5 | stub resize portrait to landscape and back, plus the redraw count | a page that ignores its window, and a page that redraws twice for one rotation |

## What the code round changed beyond this plan

- **Three existing tests needed a stub window**, because the page asks for one now: `tests/unit/overlay-page.test.mjs`'s
  "the inlined page script runs and draws the overlay" and `tests/adversarial/render-culling-output.test.mjs`'s A11 both
  ran the page's script against a document only, and `tests/unit/demo-page.test.mjs` asserted the literal
  `demoScreen({ state: demoState(DEMO) })` that the tail no longer carries. The plan said one test file extended; it
  was three, for one reason: the page is a browser page now, and a page that reads its window cannot run without one.
- **The module draws with `const { svg } = demoScreen(...)`**, not `demoScreen(...).svg`, because the page tests' "a
  source names an image file" guard matches `.svg` and a member access would have tripped a guard that is right.
- **A2 gained its first two clauses as tests.** T-016's file walked every rect inside its own panel but never asserted
  that a panel is inside the viewport or that two panels do not overlap, so the criterion's first two clauses had no
  test behind them. They do now, at all three sizes, in that file and with that file's own walk.

## The gate number, quoted for the commit it belongs to

A gate number belongs to one commit. The round's first commit `0c3f059` gated 270/270; `f47e5e2`, which reverted this
round's edits to `tests/adversarial/**` and moved the containment walk into `tests/unit/viewport.test.mjs`, gates
**264/264**. The number quoted in the round's report is the one for the commit at the tip, and the log path is quoted
with it, so anyone can check it.
