# Review R-0 - T-017 the screen fills the device

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: `e49fd206c6` (plan revision 1, with D-001 to D-005)
Gate: PASS - `npm test` (`node --test 'tests/**/*.test.mjs'`) -> 246 tests, 246 pass, 0 fail, 70.5s, at `f238c84` with this candidate's plan files

Verdict: APPROVE

Two minors, neither blocking, both cheap to answer in the code round. The plan's reading of what is missing is right
and I re-measured every number it uses to say so: the layout already does the work at all three sizes, and what is
broken is the page - one call to `demoScreen` at a fixed 844x390, then a CSS rule that scales that drawing to the
window's width. The five criteria each have a test that can only pass one way, the mutations named for them target
distinct assertions, and the one decision that could have gone wrong for the design (portrait support) is the
owner's own instruction and leaves the landscape arrangement intact.

## What I read at this commit

`plan.md`, all five decisions in `decisions/`, `task.md`, `acceptance.md`, then `docs/design/game-design.md`,
`docs/protocol/ai-to-ai-loop-spec.md` and `docs/protocol/roles/reviewer.md`; against the code:
`src/ui/screen.mjs`, `src/ui/layout.mjs`, `src/render/camera.mjs`, `src/ui/draw.mjs`, `demo/build.mjs`,
`tests/unit/demo-page.test.mjs` and `tests/adversarial/t016-panels-on-a-real-board.test.mjs`.

Starting-document hashes: `game-design` `e49374fdd37e`, `ai-to-ai-loop-spec` `d24f01c5e87c`, `roles/reviewer`
`7fdf251a1beb`, `implementation` `4d6ec54ee1d7`, `AGENTS` `b8b8a628cd0c`.

What changed since my last turn: **`game-design.md` moved** - `a7fd67a` (A-031) removed the scenario/map editor
(7 insertions, 58 deletions: section 16, the fifteenth addition, the sixth phase's editor entry, and the editor
option in the focus list, with "15 additions" now "14"). Nothing in it touches the screen, the viewport or touch.
The other four are unchanged. Also **T-016 is DONE**: the operator resolved the escalation at `f238c84` after
running the gate itself (246/246), and its note records that a bare `node --test` over the whole tree also runs
`loop/tasks/T-012-land-combat/reviewer-tests/army-combat-boundaries.test.mjs`, which fails and is outside the
project's scope - `npm test` is the gate command.

## The plan's claims, checked against the bytes

I built the camera the way the screen builds it (`fitCamera(map, viewport, DEMO.padding)` ->
`fittedMapRect({map, camera, viewport})` -> `layoutHud({viewport, rows, mapRect})`, `src/ui/screen.mjs:246-248`)
and drew `demoScreen({ state: demoState(), viewport })` at each size.

| the plan says | what I measured |
| --- | --- |
| 844x390: map 577x374 at (133, 8), 65.6% | 577.12x374.00 at (133.44, 8.00), 65.57% |
| 393x852: map 377x244 at (8, 304), 27.5% | 377.00x244.31 at (8.00, 303.84), 27.51% |
| 390x844: map 374x242 at (8, 301), 27.5% | 374.00x242.37 at (8.00, 300.82), 27.54% |
| 360x800: map 344x223 at (8, 289), 26.6% | 344.00x222.93 at (8.00, 288.54), 26.63% |
| every panel inside the viewport at every size, no two overlapping | 7 panels at each size, none outside, no intersecting pair, at all four |
| the page draws once at `DEMO.viewport` | `demo/build.mjs:89` calls `demoScreen({ state: demoState(DEMO) })` and `src/ui/screen.mjs:167` defaults `viewport = DEMO.viewport` |
| the page's CSS scales that drawing | `demo/build.mjs:105-106`: `#map` is `width: 100%`, `#map svg` is `width: 100%; height: auto` |
| the page test never executes the page | 40 lines: byte identity against `buildPage`, four substring greps and one literal on the page's `demoScreen` call. A page that ignores its window passes it |
| one redraw costs 42.9 ms and 216,174 bytes at 393x852 | reproduced from the cited script's own record (`agents/muse/evidence/t021-share-and-clock.out.txt`: `svgBytes 216174`, `drawUsMedian 42977.175`), but that is the **played end-of-match** state; the state the page draws is 182,291 bytes and one draw of it took about 19 ms in my probe. The dedupe decision holds either way |
| the drawn svg can carry the viewport's own size | the root element is `<svg ... width="393.00" height="852.00" viewBox="0 0 393.00 852.00" data-screen="1">` - it does, formatted to two decimals |
| A5's "byte-identical second draw" is provable | two consecutive draws of one state are byte-identical: 182,291 bytes portrait, 182,178 landscape. Drawing does not mutate the state |

Design check: `game-design.md:1048` puts the phone in landscape and `:1069` says the interface is unified across
devices with its presentation following the screen size; `:1077-1078` put the map in the middle and the minimap in
a corner. Portrait is the owner's later instruction in `task.md`, not a design change, and the plan adds portrait
without removing the landscape arrangement, so no decision here contradicts the design.

## Findings

- **O-1 (minor)** - the mount contract and the page's tail draw either twice or never: `mountScreen` draws, and
  the page then calls `redraw()` on an unchanged viewport, which the dedupe skips. File:
  `objections/O-1-mountscreen-draws-and-the-page-draws-again.md`.
- **O-2 (minor)** - the planned fixed map can be a scrollbar wider than the space it is drawn into, and neither a
  node test nor a `--hide-scrollbars` render would show it. File:
  `objections/O-2-the-fixed-map-overflows-the-viewport-by-the-scrollbar.md`.

Notes, not objections:

- `tests/unit/demo-page.test.mjs` asserts the literal `demoScreen({ state: demoState(DEMO) })` on the page. The new
  tail drops that literal, so it has to be replaced by an assertion naming `mountScreen` **and** by one that
  `mountScreen` draws through `demoScreen` - otherwise the page stops being tied to the export the other tests call
  (T-003's D-010), which is the whole reason that literal is there.
- A1's assertion must parse the svg's attributes, not string-match `width="393"`: the drawing formats its size to
  two decimals (`width="393.00"`). `num()` in the T-016 adversarial file already does it that way.
- A2's reuse: `tests/adversarial/t016-panels-on-a-real-board.test.mjs` keeps its sizes in a local
  `VIEWPORTS = [{390,844},{844,390}]` and exports nothing, so the smallest reuse is adding 360x800 to that list
  (all three sizes pass its walk today, per the table above) while keeping its six assertions intact.
- `ui/viewport.mjs` belongs at the end of `PAGE_MODULES`, after `ui/screen.mjs`: it reads `demoScreen` only when
  `mountScreen` is called, so nothing it needs is initialized later.

## Evidence

The table above is my own run, in `.worktrees/reviewer`, against the plan files at this candidate:
`fitCamera`/`fittedMapRect`/`layoutHud` imported from `src/render/camera.mjs` and `src/ui/layout.mjs`, then
`demoScreen({ state: demoState(), viewport }).svg` at 844x390, 393x852, 390x844 and 360x800 - map rectangle, share
of the viewport, panel count, containment, pairwise intersection, the svg's own width and height, and its byte
length. Determinism: two consecutive draws compared with `===`.

Gate: `npm test` -> `# pass 246`, `# fail 0`, 70.5s, at `f238c84` with this candidate's plan files; the worktree was
clean afterwards.

Objection mechanics: O-1 and O-2 are both `Severity: minor`, so neither blocks this approval; I close them myself
once the code round shows the answer.
