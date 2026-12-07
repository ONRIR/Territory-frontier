/**
 * A7 and A8: colour per terrain and per owner, and the overlay applies to owned tiles only.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder, TERRAIN_NAMES } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { expand } from '../../src/core/expansion.mjs';
import {
  TERRAIN_COLORS, PLAYER_COLORS, playerColor,
} from '../../src/render/palette.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { buildScene } from '../../src/render/scene.mjs';

const HEX = /^#[0-9a-f]{6}$/;
const VIEWPORT = { width: 844, height: 390 };

function game({ seed = 99, players = ['p1', 'p2'] } = {}) {
  const map = generateMap({ width: 16, height: 12, seed });
  const ownership = createOwnership();
  const ledger = createLedger(Object.fromEntries(players.map((p) => [p, 900])));
  const land = tilesInOrder(map).filter((t) => t.terrain !== 'water');
  players.forEach((playerId, index) => {
    const start = land[Math.floor((land.length * (index + 1)) / (players.length + 1))];
    if (ownership.setStart(playerId, start, map).ok) expand({ map, ownership, ledger, playerId, tile: start });
  });
  for (let pass = 0; pass < 20; pass += 1) {
    for (const playerId of players) {
      for (const tile of land) {
        if (ownership.countFor(playerId) >= 8) break;
        expand({ map, ownership, ledger, playerId, tile });
      }
    }
  }
  return { map, ownership, ledger, players };
}

test('every terrain has a distinct valid colour', () => {
  const design = ['plains', 'forest', 'desert', 'mountains', 'river', 'water'];
  for (const name of design) {
    assert.ok(TERRAIN_NAMES.includes(name), `the map module has no terrain ${name}`);
  }
  const seen = new Map();
  for (const name of TERRAIN_NAMES) {
    const colour = TERRAIN_COLORS[name];
    assert.ok(HEX.test(colour), `the colour for ${name} is ${colour}, not #rrggbb`);
    assert.ok(!seen.has(colour), `${name} and ${seen.get(colour)} share the colour ${colour}`);
    seen.set(colour, name);
  }
  assert.equal(seen.size, TERRAIN_NAMES.length);
  assert.ok(PLAYER_COLORS.length >= 2);
  for (const colour of PLAYER_COLORS) assert.ok(HEX.test(colour), `the player colour ${colour} is not #rrggbb`);
  assert.equal(new Set(PLAYER_COLORS).size, PLAYER_COLORS.length, 'two player colours are the same');
});

test("owned tiles take the owner's colour and unowned tiles their terrain's", () => {
  const players = ['p1', 'p2'];
  const { map, ownership } = game({ players });
  const camera = fitCamera(map, VIEWPORT, 8);
  const scene = buildScene({ map, ownership, camera, viewport: VIEWPORT, playerIds: players });

  assert.equal(scene.shapes.length, map.tiles.size, 'the fitted camera should see every tile');
  let owned = 0;
  for (const shape of scene.shapes) {
    const tile = map.tiles.get(`${shape.tile.q},${shape.tile.r}`);
    assert.ok(tile, `the scene drew ${shape.tile.q},${shape.tile.r}, which is not on the map`);
    assert.equal(shape.terrain, tile.terrain);
    const actual = ownership.ownerOf(tile);
    assert.equal(shape.owner, actual, `the shape for ${shape.tile.q},${shape.tile.r} names owner ${shape.owner}, ownership says ${actual}`);
    if (actual === null) {
      assert.equal(shape.fill, TERRAIN_COLORS[tile.terrain], `an unowned ${tile.terrain} tile was filled ${shape.fill}`);
    } else {
      owned += 1;
      assert.equal(shape.fill, playerColor(actual, players), `an owned tile was filled ${shape.fill}, not ${actual}'s colour`);
      assert.notEqual(shape.fill, TERRAIN_COLORS[tile.terrain], 'an owned tile kept its terrain colour');
    }
  }
  assert.ok(owned > 0, 'the scene drew no owned tile');
  assert.ok(owned < scene.shapes.length, 'every tile was owned, so the unowned case was not checked');
  assert.notEqual(playerColor('p1', players), playerColor('p2', players), 'two players share a colour');
  assert.equal(scene.stats.owned, owned);
  assert.equal(scene.stats.total, map.tiles.size);

  const nine = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9'];
  assert.equal(playerColor('p9', nine), playerColor('p1', nine), 'the ninth player does not repeat the first colour');
});
