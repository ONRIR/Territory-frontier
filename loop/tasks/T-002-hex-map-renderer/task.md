# T-002 - See the territory: a hex map renderer for a phone screen

**Requester:** the orchestrator operator, acting on the owner's instruction that the loop start
its own next task without asking him. The acceptance criteria are fixed here and only the
Reviewer ticks them.
**Depends on:** T-001 (hex grid, deterministic generation, ownership), which is DONE and on
`main`.

## Goal

Turn `{map, ownership}` into something a person can look at: a rendering core that lays the hex
grid out in pixels, colours every tile by terrain and by who owns it, culls what the camera
cannot see, and emits SVG. Plus one page that draws a generated map in a phone-sized landscape
viewport, so the owner can open a file and see the game instead of reading tests.

## Why this next

The design document's own build order (T-001's task note, section 21) puts the map and expansion
first; the model is now there and nobody can see it. Section 3 of the design document calls the
map "the heart of the game", and section 2 asks for a phone interface that is not a shrunken
desktop - a landscape viewport, a zoomable map, and colours that make territory readable at a
glance. Nothing else in the design can be judged until the map is on a screen.

## In scope

1. **Geometry** (`src/render/layout.mjs`): tile centre in pixels, the six polygon vertices, the
   inverse (a pixel back to a tile), and a viewport fit for a given screen size and map size.
2. **Camera** (`src/render/camera.mjs`): centre, zoom, and the visible rectangle; culling is
   decided here, not by the drawing code.
3. **Palette** (`src/render/palette.mjs`): a colour per terrain from the six in the design, a
   colour per player, and the rule that decides what an owned tile looks like.
4. **Scene** (`src/render/scene.mjs`): `{map, ownership, camera, viewport}` to an ordered draw
   list of polygons, culled to what is visible, deterministic in order.
5. **SVG output** (`src/render/svg.mjs`): the draw list to an SVG string, with no DOM and no
   dependency, so the whole renderer is testable under `node --test`.
6. **A page** (`demo/index.html`): opens in a browser, imports those modules, generates a map
   from a seed, gives two players some tiles, and draws it in an 844x390 landscape viewport.
7. **Tests** in `tests/unit/` and `tests/property/` that prove every acceptance criterion.

## Out of scope

- Touch input, gestures, pinch zoom, hit-testing a tap to a selection. The inverse mapping is in
  scope as a function; wiring it to input is not.
- The HUD, the minimap, menus, and any game loop or tick.
- PixiJS, React, TypeScript, WebGL, and any dependency or build step. The design document's
  section 12 picks PixiJS and React for the eventual client; this task deliberately builds the
  renderer as dependency-free modules that the later client can drive, and that decision is
  recorded rather than assumed.
- Terrain art, textures, sprites, animation, labels and borders between empires.

## Rules that apply to this task

- ES modules, no dependencies, no build step. Every module under `src/render/` must run under
  `node --test` with no DOM: no `document`, no `window`, no `canvas`.
- Determinism: the same inputs produce a byte-identical SVG string. No clock, no
  `Math.random`, no iteration-order dependence.
- The map and ownership are read, never modified. A renderer that mutates the model is a bug.
- Pixels are numbers; a tile's geometry is a pure function of its coordinates, the hex size and
  the origin. No per-tile stored geometry.
- The page must load with no network access and import only files in this repository.

## Definition of done

`loop/tasks/T-002-hex-map-renderer/acceptance.md`, every box ticked, a green gate on `main`,
and a reviewer approval that cites the tests it ran. The owner can open `demo/index.html` and
see a coloured hex map.
