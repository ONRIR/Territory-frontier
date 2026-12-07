/**
 * The canonical byte form (D-006, A12).
 *
 * "Byte-identical" only means something against a defined sequence: every collection is sorted
 * by its key, nothing is a float, nothing reads a clock, and a missing value is a dash.
 */

import { key } from './hex.mjs';
import { tilesInOrder } from './map.mjs';

export function serializeState({ map, ownership, ledger }) {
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
  for (const [playerId, tileKey] of ownership.startEntries()) {
    lines.push(`start:${playerId}:${tileKey}`);
  }
  return lines.join('\n');
}

export { key };
