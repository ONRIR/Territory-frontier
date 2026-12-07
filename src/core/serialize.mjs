/**
 * The canonical byte form (D-006, A12).
 *
 * "Byte-identical" only means something against a defined sequence: every collection is sorted
 * by its key, nothing is a float, nothing reads a clock, and a missing value is a dash.
 */

import { key } from './hex.mjs';
import { tilesInOrder } from './map.mjs';
import { TREASURY_RESOURCES } from './economy.mjs';

/**
 * `treasury` and `buildings` are optional (T-008's D-004, T-009's D-004): a caller that passes none gets exactly the byte form T-001..T-007
 * had, and a caller that passes one gets the seven `resource:` lines between the player lines and the
 * start lines. Gold is the `player:` line the ledger already writes, and population is the map's own
 * tile lines, so neither is written twice.
 */
export function serializeState({ map, ownership, ledger, treasury, buildings }) {
  const lines = [];
  lines.push(`map:${map.width}x${map.height}:${map.seed}`);
  for (const tile of tilesInOrder(map)) {
    const owner = ownership.ownerOf(tile);
    lines.push(
      `tile:${tile.q},${tile.r}:${tile.terrain}:${tile.population}:${tile.resource}:${owner === null ? '-' : owner}`,
    );
  }
  for (const [playerId, balance] of ledger.entries()) {
    lines.push(`player:${playerId}:${balance}`);
  }
  if (treasury) {
    // The player set is stated, not discovered by reading (O-5): every nation the ledger knows, the
    // treasury knows, or the ownership gave a start tile is written, whether or not anything has read
    // its stocks. A read must never be able to change these bytes.
    const players = new Set(ledger.entries().map(([playerId]) => String(playerId)));
    for (const playerId of treasury.players()) players.add(playerId);
    for (const [playerId] of ownership.startEntries()) players.add(String(playerId));
    const ordered = [...players].sort((a, b) => a.localeCompare(b));
    for (const playerId of ordered) {
      for (const resource of TREASURY_RESOURCES) {
        lines.push(`resource:${playerId}:${resource}:${treasury.balanceOf(playerId, resource)}`);
      }
    }
  }
  if (buildings) {
    for (const building of buildings.entries()) {
      lines.push(`building:${building.playerId}:${building.q},${building.r}:${building.type}:${building.level}`);
    }
  }
  for (const [playerId, tileKey] of ownership.startEntries()) {
    lines.push(`start:${playerId}:${tileKey}`);
  }
  return lines.join('\n');
}

export { key };
