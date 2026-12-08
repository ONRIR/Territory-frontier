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
import { createTreasury } from '../core/economy.mjs';
import { BUILDING_TYPES, createBuildings } from '../core/buildings.mjs';
import { createState, step } from '../core/simulation.mjs';
import { generateMap, tilesInOrder } from '../core/map.mjs';
import { createOwnership } from '../core/ownership.mjs';
import { expand } from '../core/expansion.mjs';
import { recordsAt, countAt, UNIT_TYPE_NAMES } from '../core/army.mjs';
import { fitCamera } from '../render/camera.mjs';
import { buildScene } from '../render/scene.mjs';
import { buildOverlay } from '../render/overlay.mjs';
import { overlayToSvg } from '../render/overlay-svg.mjs';
import { fittedMapRect, layoutHud } from './layout.mjs';
import { drawScreen } from './draw.mjs';
import { formatValue } from './format.mjs';
import { buildSnapshot, nationName, BUILD_BUTTONS } from './snapshot.mjs';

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
 * The demo's state: the same map, the same two nations, the same budget and the same forty tiles each that
 * `demoWorld` builds, as a state the engine owns. T-014's D-006: the page draws a state, so it needs one.
 */
export function demoState(config = DEMO) {
  const settings = { ...DEMO, ...config };
  const state = createState({
    width: settings.width,
    height: settings.height,
    seed: settings.seed,
    players: [...settings.players],
    budget: settings.budget,
  });
  const land = tilesInOrder(state.map).filter((tile) => tile.terrain !== 'water');
  const playerIds = [...settings.players];
  for (let pass = 0; pass < 40; pass += 1) {
    let grew = false;
    for (const playerId of playerIds) {
      if (state.ownership.countFor(playerId) >= settings.tilesPerPlayer) continue;
      for (const tile of land) {
        if (state.ownership.countFor(playerId) >= settings.tilesPerPlayer) break;
        if (expand({ map: state.map, ownership: state.ownership, ledger: state.ledger, playerId, tile }).ok) grew = true;
      }
    }
    if (!grew) break;
  }
  state.tick = settings.turn;
  return state;
}

/**
 * A state built from the old `{ map, ownership, turn }` shape, for the tests that still call the screen that
 * way: an empty ledger, no buildings and no units, so nothing is invented and the treasury reads 0.
 */
function stateFromWorld({ map, ownership, turn = 0, players = [] }) {
  const playerIds = players.length ? [...players] : [...new Set(ownership.entries().map(([, owner]) => owner))].sort();
  return {
    map,
    ownership,
    ledger: createLedger(Object.fromEntries(playerIds.map((id) => [id, 0]))),
    treasury: createTreasury(Object.fromEntries(playerIds.map((id) => [id, {}]))),
    buildings: createBuildings(),
    units: [],
    taxLevels: Object.fromEntries(playerIds.map((id) => [id, 'medium'])),
    tick: turn,
  };
}

/**
 * The commands the controls issue, from one list (T-014's D-001). A control that is not in this list is drawn and inert.
 *
 * Which controls are inert, and why (T-017b round 5, Main's 04:06 call): the action bar's FORTIFY, SUPPLY, ATTACK and
 * RETREAT are not command types, and the card's DEFENSE POST and MISSILE SILO name no building among the engine's
 * twelve - those six are drawn and do not press. Every control that *is* in this list dispatches a command
 * `validateCommand` accepts, and `tests/unit/controls-validate.test.mjs` is the test that holds this list to it: it
 * validates every command the screen draws, at three sizes and with several selections. This comment used to claim that
 * test existed before it did, which is how three build buttons dispatched malformed commands through a green gate.
 */
/**
 * What the send control dispatches (T-017b's D-002, Main's call of 02:23 on 2026-12-08): **one press sends, on the
 * selected tile, the type with the most units there and that type's whole count.** No mode, no second press, no
 * arming step - A6 says a press on the control sends, and the design describes no arming anywhere.
 *
 * The type is read through the engine's own `recordsAt`/`countAt`, so there is no unit table in `src/ui`, and the
 * tie-break is `UNIT_TYPE_NAMES` order. On a tile with no units the same tie-break decides, which is why an empty
 * tile sends `recruit <playerId> <q>,<r> infantry 1`: `selectedTile` falls back to an owned tile that need hold no
 * force, so the first press a fresh demo offers is the empty one, and `commandLine` refuses a recruit with no type.
 */
export function sendCommand({ playerId, tile, units = [] } = {}) {
  if (!playerId || !tile) return null;
  const target = { q: tile.q, r: tile.r };
  const held = recordsAt(units, playerId, target);
  if (held.length === 0) return { type: 'recruit', playerId, tile: target, unit: UNIT_TYPE_NAMES[0], count: 1 };
  let unit = UNIT_TYPE_NAMES[0];
  let count = 0;
  for (const type of UNIT_TYPE_NAMES) {
    const here = countAt(units, playerId, target, type);
    if (here > count) {
      unit = type;
      count = here;
    }
  }
  return { type: 'recruit', playerId, tile: target, unit, count };
}

const CONTROL_LIST = Object.freeze([
  Object.freeze({ id: 'turn-next', command: ({ playerId }) => ({ type: 'end-step', playerId }) }),
  Object.freeze({ id: 'action-expand', command: ({ playerId, tile }) => ({ type: 'expand', playerId, tile }) }),
  Object.freeze({ id: 'action-send', command: ({ playerId, tile, units }) => sendCommand({ playerId, tile, units }) }),
  ...BUILD_BUTTONS.filter((building) => BUILDING_TYPES.includes(building.builds ?? building.id))
    .map((building) => Object.freeze({
      id: `build-${building.id}`,
      command: ({ playerId, tile }) => ({
        type: 'build', playerId, tile, building: building.builds ?? building.id, level: 1,
      }),
    })),
]);

/** The controls for one draw: the rectangle the layout drew, with the command from the one list above. */
function controlsFor({
  hud, playerId, tile, units = [],
}) {
  const byId = new Map(hud.hits.map((hit) => [hit.id, hit]));
  const controls = [];
  for (const entry of CONTROL_LIST) {
    const hit = byId.get(entry.id);
    if (!hit) continue;
    const command = entry.command({ playerId, tile, units });
    // A control with nothing to send is not a control: with no selected tile the send entry has no command, and a
    // press that dispatched `null` would be a press the page reports as done and the engine never sees.
    if (!command) continue;
    controls.push({ id: entry.id, rect: { x: hit.x, y: hit.y, w: hit.w, h: hit.h }, command });
  }
  return controls;
}

/**
 * The page's whole SVG: the snapshot, the layout, the camera fitted to the map area, the scene and
 * the drawing, in that order.
 *
 * T-014's D-002: called with a `state` it applies `commands` through `step` once, draws the result and returns
 * `{ svg, state, controls, refused }`. Called with the old `{ map, ownership, turn }` shape it returns the bytes,
 * which is what T-003's, T-007's and the reviewer's adversarial tests already assert.
 */
export function demoScreen({
  state,
  map,
  ownership,
  turn,
  commands = [],
  selected = null,
  viewport = DEMO.viewport,
  result = null,
  strip = undefined,
  resources = null,
} = {}) {
  const legacy = state === undefined || state === null;
  if (legacy) {
    if (!map || !ownership) throw new Error('demoScreen needs a map and an ownership, or a state');
  } else if (!state.map || !state.ownership) {
    throw new Error('demoScreen needs a state with a map and an ownership');
  }
  const before = legacy ? stateFromWorld({ map, ownership, turn, players: DEMO.players }) : state;
  let drawn = before;
  let refused = [];
  let outcomes = [];
  // T-014's O-12: `step` advances the state it is given in place, so the balance a step starts from has to be
  // read before it runs. This is the only reading of the past the screen takes, and it exists so the chip's
  // delta is the movement the ledger actually made.
  const deltaPlayer = selectedPlayerId(before, selected);
  const goldBefore = before.ledger.balanceOf(deltaPlayer);
  if (!legacy && Array.isArray(commands) && commands.length > 0) {
    const stepped = step({ state: before, commands });
    drawn = stepped.state;
    outcomes = stepped.outcomes;
    refused = stepped.outcomes.filter((outcome) => !outcome.ok);
  }
  if (legacy) {
    const { svg } = drawState({
      state: drawn, selected, viewport, result: null, strip, resources,
    });
    return svg;
  }
  // T-014's O-12: the money chip's delta is the movement this step actually made - the balance it ended at less
  // the balance it started from. The drawn value and the drawn delta therefore describe the same movement, and
  // since T-015 the settlement's reported net is that same number.
  //
  // T-016's O-15: the fallback is decided by what ran, not by the number. An accepted `end-step` prints the
  // movement, including a settlement that nets exactly zero; the nation's forecast stands in only when no
  // settlement ran at all (a refused command, or no command). `movement === 0 ? null : movement` could not tell a
  // refused build from a step that legitimately netted nothing, and printed the forecast where the truth was 0.
  // A-106 (Main, 2026-12-08): the settlement that decides this is the *selected nation's own*. Before that, any
  // nation settling replaced the selected nation's forecast with that nation's movement of zero, so a bar headed
  // with one nation's name reported nothing moving because somebody else had settled. The chip is about the nation
  // the screen describes; another nation's turn is not its movement.
  const settled = outcomes.some((outcome) => outcome.ok && outcome.type === 'end-step'
    && String(outcome.playerId) === String(deltaPlayer));
  const goldDelta = settled ? drawn.ledger.balanceOf(deltaPlayer) - goldBefore : null;
  // T-017b's O-10: the step's own refusal is drawn. `press` already returned it, and the plan's item 6 asks the page
  // to show it - a control that sends an exact count can be refused, and a page that only advances the turn teaches
  // the player that the press did nothing for no reason. The toast band carries it; nothing else on the page moves.
  const notice = refused.length > 0
    ? { title: 'REFUSED', detail: String(refused[0].reason ?? 'the rules refused that') }
    : null;
  const drawnScreen = drawState({
    state: drawn, selected, viewport, result, goldDelta, strip, notice, resources,
  });
  const { svg, hud } = drawnScreen;
  const playerId = selectedPlayerId(drawn, selected);
  const tile = selectedTile(drawn, playerId, selected);
  return {
    svg,
    state: drawn,
    controls: controlsFor({
      hud, playerId, tile, units: drawn.units,
    }),
    refused,
    outcomes,
  };
}

/** The nation the screen describes: the selected one, or the first in sorted order. */
function selectedPlayerId(state, selected) {
  const ids = [...new Set(state.ownership.entries().map(([, owner]) => owner))].sort();
  const chosen = selected && selected.playerId !== undefined ? String(selected.playerId) : ids[0];
  return ids.includes(chosen) ? chosen : ids[0];
}

/** The tile a command acts on: the selected one, or the nation's first owned tile, in map order. */
function selectedTile(state, playerId, selected) {
  if (selected && Number.isInteger(selected.q) && Number.isInteger(selected.r)) return { q: selected.q, r: selected.r };
  const owned = state.ownership.ownedTiles(playerId).map((tile) => ({ q: tile.q, r: tile.r }));
  const land = tilesInOrder(state.map).filter((tile) => tile.terrain !== 'water');
  const order = new Map(land.map((tile, index) => [`${tile.q},${tile.r}`, index]));
  owned.sort((a, b) => (order.get(`${a.q},${a.r}`) ?? 0) - (order.get(`${b.q},${b.r}`) ?? 0));
  return owned[0] ?? null;
}

/**
 * One draw: the snapshot, the layout, the camera, the scene, the overlay and the bytes.
 *
 * Exported since T-017b so A3's diff can be taken as a drawing compared with a drawing: `strip: STRIP.base` draws
 * the base commit's geometry from the current code, which is the only way "nothing else moved" can be checked by
 * bytes instead of argued.
 */
export function drawState({
  state, selected, viewport, result, goldDelta = null, strip = undefined, notice = null, resources = null,
}) {
  const map = state.map;
  const ownership = state.ownership;
  const playerId = selectedPlayerId(state, selected);
  const playerIds = [...new Set(ownership.entries().map(([, owner]) => owner))].sort();
  const tile = selectedTile(state, playerId, selected);
  const built = buildSnapshot({
    state, selectedId: playerId, selectedTile: tile, goldDelta, notice,
  });
  // T-025 (A-102 point 2): a caller may hand the drawing its own row set, which is how the six-chip fixture that
  // reproduces T-017b's golden draws the T-017b bar through this same code path. The shipped page passes nothing and
  // draws the snapshot's own nine rows.
  const snapshot = resources ? { ...built, resources } : built;
  // T-007 (O-1): the camera is fitted once, the rectangle the map is drawn at is derived from it,
  // and both the scene and the layout are given it. Before this the layout ran one line before
  // `fitCamera` and could not see the bands the fit leaves.
  const camera = fitCamera(map, viewport, DEMO.padding);
  const mapRect = fittedMapRect({ map, camera, viewport });
  const hud = layoutHud({
    viewport, rows: snapshot.nations.length, mapRect, strip, resources: snapshot.resources,
  });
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
  const svg = drawScreen({
    hud,
    snapshot,
    mapScene,
    overlay: overlayToSvg(overlay, { viewport }),
    result,
  });
  return { svg, hud };
}

/** The bytes for the old shape, kept so a caller that only wants the drawing still gets a string. */
export function renderScreen({ map, ownership, turn, viewport = DEMO.viewport } = {}) {
  return demoScreen({ map, ownership, turn, viewport });
}
