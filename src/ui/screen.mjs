/**
 * The one function the page calls (D-010).
 *
 * `demo/index.html` is a string, and a test process has no document, so the page's drawing is a
 * function call rather than a script a test has to execute or grep: the page inlines these
 * modules and calls `demoScreen(demoWorld(DEMO))`, and the A5 join test calls the same export and
 * counts the leaderboard rows it drew. There is one demo world and one screen, and both sides
 * build them here, so the page and the tests cannot describe different worlds.
 *
 * `DEMO` is the single definition of the demo. `demo/build.mjs` reads it from here rather than
 * keeping a second copy, which is what made "the demo" mean two things in the round-2 review.
 */

import { createLedger } from '../core/ledger.mjs';
import { generateMap, tilesInOrder } from '../core/map.mjs';
import { createOwnership } from '../core/ownership.mjs';
import { expand } from '../core/expansion.mjs';
import { fitCamera } from '../render/camera.mjs';
import { buildScene } from '../render/scene.mjs';
import { buildOverlay } from '../render/overlay.mjs';
import { overlayToSvg } from '../render/overlay-svg.mjs';
import { fittedMapRect, layoutHud } from './layout.mjs';
import { drawScreen } from './draw.mjs';
import { formatValue } from './format.mjs';
import { buildSnapshot, nationName } from './snapshot.mjs';

/** The demo's map, its two players, its turn and the screen it is fitted to. Fixed, so it is stable. */
export const DEMO = Object.freeze({
  width: 24,
  height: 18,
  seed: 7,
  viewport: Object.freeze({ width: 844, height: 390 }),
  padding: 8,
  players: Object.freeze(['p1', 'p2']),
  budget: 4000,
  tilesPerPlayer: 40,
  turn: 12,
});

/**
 * The map and the two expanded territories the page draws, built by the same code every time.
 * Deterministic: the map comes from the seed and the expansions walk the tiles in map order.
 */
export function demoWorld(config = DEMO) {
  const settings = { ...DEMO, ...config };
  const map = generateMap({ width: settings.width, height: settings.height, seed: settings.seed });
  const ownership = createOwnership();
  const ledger = createLedger(Object.fromEntries(settings.players.map((id) => [id, settings.budget])));
  const land = tilesInOrder(map).filter((tile) => tile.terrain !== 'water');
  const playerIds = [...settings.players];

  playerIds.forEach((playerId, index) => {
    const start = land[Math.floor((land.length * (index + 1)) / (playerIds.length + 1))];
    if (!start) throw new Error(`the demo map has no land for ${playerId}`);
    if (ownership.setStart(playerId, start, map).ok) {
      expand({ map, ownership, ledger, playerId, tile: start });
    }
  });

  for (let pass = 0; pass < 40; pass += 1) {
    let grew = false;
    for (const playerId of playerIds) {
      if (ownership.countFor(playerId) >= settings.tilesPerPlayer) continue;
      for (const tile of land) {
        if (ownership.countFor(playerId) >= settings.tilesPerPlayer) break;
        if (expand({ map, ownership, ledger, playerId, tile }).ok) grew = true;
      }
    }
    if (!grew) break;
  }

  return { map, ownership, turn: settings.turn, players: playerIds };
}

/**
 * The page's whole SVG: the snapshot, the layout, the camera fitted to the map area, the scene and
 * the drawing, in that order. Everything the page shows is derived here, from `{ map, ownership,
 * turn }` and nothing else.
 */
export function demoScreen({ map, ownership, turn, viewport = DEMO.viewport } = {}) {
  if (!map || !ownership) throw new Error('demoScreen needs a map and an ownership');
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) {
    throw new Error(`demoScreen needs a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
  const playerIds = [...new Set(ownership.entries().map(([, owner]) => owner))].sort();
  const snapshot = buildSnapshot({ map, ownership, turn, selectedId: playerIds[0] });
  // T-007 (O-1): the camera is fitted once, the rectangle the map is drawn at is derived from it,
  // and both the scene and the layout are given it. Before this the layout ran one line before
  // `fitCamera` and could not see the bands the fit leaves.
  const camera = fitCamera(map, viewport, DEMO.padding);
  const mapRect = fittedMapRect({ map, camera, viewport });
  const hud = layoutHud({ viewport, rows: snapshot.nations.length, mapRect });
  const mapScene = buildScene({ map, ownership, camera, viewport, playerIds });
  // T-004: the overlay is built from the same camera and viewport as the scene, and drawn inside
  // the map's own `<svg>`. The name and the value it shows are the leaderboard's own
  // (`nationName`, `formatValue`), so the two places cannot print different words for one nation.
  const overlay = buildOverlay({
    map,
    ownership,
    camera,
    viewport,
    nameOf: nationName,
    formatValue,
    seed: DEMO.seed,
  });
  return drawScreen({ hud, snapshot, mapScene, overlay: overlayToSvg(overlay, { viewport }) });
}
