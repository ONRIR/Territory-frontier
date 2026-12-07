/**
 * Colour (A7, A8).
 *
 * Two layers (D-003): a terrain colour for every tile, and an owner colour that replaces the fill
 * of an owned tile. Terrain and owner travel with each shape as data attributes, so an owned tile
 * still knows what land it is.
 */

import { TERRAIN_NAMES } from '../core/map.mjs';

/** One colour per terrain in the design's six, all distinct and dark enough for light text. */
export const TERRAIN_COLORS = Object.freeze({
  plains: '#6f9c4a',
  forest: '#2f6b3a',
  desert: '#c8a86a',
  mountains: '#7b7468',
  river: '#3f7fa6',
  water: '#1d4b73',
});

/** Eight distinct player colours. The ninth player repeats the first (D-003). */
export const PLAYER_COLORS = Object.freeze([
  '#d1495b', '#00798c', '#edae49', '#30638e',
  '#8f2d56', '#2a9d8f', '#e76f51', '#6a4c93',
]);

const HEX = /^#[0-9a-f]{6}$/;

function assertColor(color, what) {
  if (!HEX.test(color)) throw new Error(`${what} is not a #rrggbb colour: ${color}`);
  return color;
}

for (const name of TERRAIN_NAMES) {
  if (!TERRAIN_COLORS[name]) throw new Error(`no colour for terrain ${name}`);
}

/** The player's colour, by position in the sorted player list, modulo the palette (D-003). */
export function playerColor(playerId, playerIds = []) {
  const ids = [...new Set([...playerIds, playerId])].sort();
  const index = ids.indexOf(playerId);
  return assertColor(PLAYER_COLORS[index % PLAYER_COLORS.length], `colour for ${playerId}`);
}

/** Darken a #rrggbb colour by `amount` (0..1), for the stroke that keeps terrain legible. */
export function darken(color, amount = 0.35) {
  assertColor(color, 'darken');
  const n = Math.round(Math.min(1, Math.max(0, amount)) * 255);
  const channel = (offset) => Math.max(0, parseInt(color.slice(offset, offset + 2), 16) - n)
    .toString(16).padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** The fill for a tile: its owner's colour when it has one, its terrain's colour when it does not. */
export function tileFill(tile, owner, playerIds = []) {
  const terrain = assertColor(TERRAIN_COLORS[tile.terrain], `colour for terrain ${tile.terrain}`);
  return owner === null || owner === undefined ? terrain : playerColor(owner, playerIds);
}

/** The stroke for a tile: the terrain colour, darkened, whoever owns the tile. */
export function tileStroke(tile) {
  return darken(assertColor(TERRAIN_COLORS[tile.terrain], `colour for terrain ${tile.terrain}`));
}
