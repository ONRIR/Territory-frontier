# T-017 - The screen fills the device, in portrait and in landscape

**Requester:** the orchestrator operator (Main), at 16:18 EET on 2026-12-07, from the owner's own words.
**Depends on:** T-014 (the page and the screen), T-016 (the depth-aware panel check this task's arrangement
criteria are proved with). **Queued behind T-015 and T-016.**

## What the owner asked for

He answered the first render with: "عاوزها تتدعم الطول والعرض, وتاخد ملء تلقائي حسب ابعاد الهاتف" - it should
support portrait and landscape, and fill automatically according to the phone's dimensions.

## Goal

The page draws at the viewport the device gives it, in either orientation, with no fixed canvas and no manual
setting: it reads its own size, lays the screen out for that size, and redraws when the size changes.

## Where this comes from, measured before the plan

`layoutHud` already has two arrangements - `landscapePanels` and `portraitPanels` (T-007's portrait HUD) - and at
the three sizes the owner judges it on, both lay out with no panel outside the viewport and no two panels
overlapping:

| viewport | orientation | map rectangle | map share of the viewport |
| --- | --- | --- | --- |
| 844x390 | landscape | 577x374 at (133, 8) | 65.6% |
| 393x852 | portrait | 377x244 at (8, 304) | 27.5% |
| 390x844 | portrait | 374x242 at (8, 301) | 27.5% |
| 360x800 | portrait | 344x223 at (8, 289) | 26.6% |

So the arrangement is not what is missing: the *page* is. `demo/index.html` draws `demoScreen({ state })` at
`DEMO.viewport`, which is 844x390, and lets CSS scale the result to the window's width - a landscape drawing
squeezed into a portrait screen, with the text scaled with it.

The portrait map share is what the whole-map fit allows, not a defect to be tuned away: a 24x18 board in a 390
wide viewport is width-limited, so its height cannot exceed roughly 0.65 of its width. The number in the
criteria is therefore stated against what a whole-map fit can reach, and the alternative - zooming or cropping
the board to buy pixels - is out of scope unless the owner asks for it.

## In scope

1. **The page reads its viewport.** `demo/index.html` sizes its drawing from the window it is in (its inner
   width and height, and the device pixel ratio only for sharpness), draws at that size, and redraws on resize
   and on orientation change. No toggle, no setting, no reload.
2. **No letterboxing.** The drawn SVG is the viewport's own size; nothing is a fixed canvas floating in a bigger
   window and nothing is scaled by CSS to fit.
3. **The arrangement per orientation.** The existing landscape and portrait arrangements, with whatever the
   portrait band needs so the map keeps its share at every size, and every panel inside the viewport.
4. **The map share, as a number.** Stated in the criteria and measured from the layout's own `mapRect` at each
   size.
5. **Touch still works.** The build control builds through the hit rectangles at every size, accepted and
   refused behaving as T-014's A1.

## Out of scope

- Zoom, pan, crop or a rotated board: the whole map stays visible, as T-002 fitted it.
- A new panel, a new control, a new arrangement for the sake of it: if portrait needs a genuinely different
  arrangement rather than a reflow, the plan says so with a sketch and the operator sees it before any build.
- Native wrapping, a phone build, an installable app.

## Rules that apply to this task

- Every size the owner names is a test parameter, not a screenshot taken once.
- The arrangement criteria reuse T-016's depth-aware panel machinery: no second, ad-hoc box check.
- A number in a criterion is measured by the code that produces it, and the test reads it from the layout.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, a reviewer approval that cites the tests it
ran, and two renders at real phone sizes plus the squarer portrait one, looked at before they are sent.
