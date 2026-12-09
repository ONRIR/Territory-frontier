/**
 * T-028 - the expansion scan stops repeating itself, without moving a single order.
 *
 * The risk this task carries is not that the scan is wrong; it is that a faster scan visits the same candidates in a
 * different order. `tieBreak` in `src/core/ai.mjs` draws from the seeded generator (`tied[Math.floor(rng() * len)]`), so
 * the order the tied candidates were pushed in is part of the order the nation issues. Two scans that find the same tiles
 * in a different order issue a different order set for the same seed.
 *
 * So A1 is a golden captured from the PRE-CHANGE build (agent/architect 07bde6d, before any src/ file moved) on nine
 * fixed fixtures - 4,000, 8,000 and 16,000 cells, seeds 1, 7 and 13, both nations - and this file replays them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createState } from '../../src/core/simulation.mjs';
import { decide, expansionCandidates, isExpansionCandidate } from '../../src/core/ai.mjs';
import { key, neighbors } from '../../src/core/hex.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const golden = JSON.parse(readFileSync(join(ROOT, 'tests/unit/fixtures/decide-golden-t028.json'), 'utf8'));
const SIZES = { '4096': [80, 50], '8000': [100, 80], '16000': [160, 100] };
const PLAYERS = ['p1', 'p2'];

/** The fixture prep every figure in this task was taken with: seed 7, two nations, budget 150, 28% of the land each. */
function prep(w, h) {
  const state = createState({ width: w, height: h, seed: golden.prep.stateSeed, players: PLAYERS, budget: golden.prep.budget });
  const tiles = [...state.map.tiles.values()].filter((t) => t.terrain !== 'water');
  const cap = Math.floor(tiles.length * golden.prep.landPerNation);
  const aEnd = Math.min(tiles.length, cap * 2);
  let a = 0;
  let b = 0;
  for (const t of tiles.slice(0, aEnd)) { if (a >= cap) break; if (state.ownership.claim(t, 'p1', state.map).ok) a += 1; }
  for (const t of tiles.slice(aEnd)) { if (b >= cap) break; if (state.ownership.claim(t, 'p2', state.map).ok) b += 1; }
  return state;
}

/** The A4 tie board: one tile each, at opposite ends of the land list in map order, so the cheapest candidates tie. */
function tiePrep() {
  const [w, h] = golden.tie.board;
  const state = createState({ width: w, height: h, seed: golden.tie.stateSeed, players: PLAYERS, budget: golden.prep.budget });
  const tiles = [...state.map.tiles.values()]
    .filter((t) => t.terrain !== 'water')
    .sort((x, y) => (x.q - y.q) || (x.r - y.r));
  state.ownership.claim(tiles[0], 'p1', state.map);
  state.ownership.claim(tiles[tiles.length - 1], 'p2', state.map);
  return state;
}

test('A1: every decision on the nine fixed fixtures is identical to the pre-change build', () => {
  for (const row of golden.fixtures) {
    const [w, h] = SIZES[row.size];
    const state = prep(w, h);
    assert.equal(state.map.tiles.size, row.cells, `the ${row.size} fixture must be the board the golden was taken on`);
    const p1 = decide(state, 'p1', row.seed, []);
    assert.deepEqual(p1, row.p1, `${row.size} cells, seed ${row.seed}: p1's orders moved`);
    const p2 = decide(state, 'p2', row.seed, p1);
    assert.deepEqual(p2, row.p2, `${row.size} cells, seed ${row.seed}: p2's orders moved`);
  }
});

test('A4: the candidate set is the one the rung computed inline before T-028, tile for tile and in map order', () => {
  // The pre-T-028 filter, written out again rather than imported, so this is a comparison and not a tautology.
  const reference = (state, playerId) => {
    const out = [];
    for (const tile of [...state.map.tiles.values()].sort((x, y) => (x.q - y.q) || (x.r - y.r))) {
      if (tile.terrain === 'water') continue;
      if (state.ownership.ownerOf(tile) !== null) continue;
      const touching = neighbors(tile.q, tile.r).some((neighbour) => {
        const other = state.map.tiles.get(key(neighbour.q, neighbour.r));
        return other ? state.ownership.ownerOf(other) === playerId : false;
      });
      if (touching) out.push(tile);
    }
    return out;
  };

  const boards = [
    { label: 'the tie board', state: tiePrep() },
    { label: '4,000 cells, seed 7', state: prep(80, 50) },
    { label: '8,000 cells, seed 7', state: prep(100, 80) },
  ];
  for (const { label, state } of boards) {
    for (const playerId of PLAYERS) {
      const expected = reference(state, playerId);
      const actual = expansionCandidates({ map: state.map, ownership: state.ownership, playerId });
      assert.deepEqual(actual, expected, `${label}: the candidate list for ${playerId} is not the one the inline filter gives`);
      for (const tile of actual) {
        assert.equal(isExpansionCandidate(tile, { map: state.map, ownership: state.ownership, playerId }), true);
      }
    }
  }
});

test('A4: the tie fixture picks the same tiles per seed as the pre-change build', () => {
  for (const row of golden.tie.cases) {
    const state = tiePrep();
    const p1 = decide(state, 'p1', row.seed, []);
    assert.deepEqual(p1, row.p1, `the tie board with seed ${row.seed}: p1's picks moved`);
    const p2 = decide(state, 'p2', row.seed, p1);
    assert.deepEqual(p2, row.p2, `the tie board with seed ${row.seed}: p2's picks moved`);
  }
  // The fixture is only a tie fixture if the seeds actually diverge: three seeds, three different order lists.
  const shapes = new Set(golden.tie.cases.map((c) => JSON.stringify(c.p1.map((o) => o.tile ?? o.type))));
  assert.equal(shapes.size, golden.tie.cases.length, 'the tie board must make the seeds pick differently, or it pins nothing');
});

test('A2: the expand rung no longer walks the map on every pass', () => {
  const src = readFileSync(join(ROOT, 'src/core/ai.mjs'), 'utf8');
  const start = src.indexOf('let expandPass = 0;');
  assert.ok(start > 0, 'the rung must still be findable');
  const end = src.indexOf('// Rung 4', start);
  assert.ok(end > start, 'the rung must end before rung 4');
  const rung = src.slice(start, end);
  assert.equal(rung.includes('tilesInOrder'), false, 'the rung must not walk the whole map inside a pass');
  assert.ok(rung.includes('frontierInMapOrder'), 'the rung iterates the frontier, in map order');
});

test('A2: the AI path carries an owned index, so the expansion cost reads the cached list', () => {
  const state = prep(80, 50);
  assert.equal(typeof state.ownership.ownedIndex, 'function', 'createOwnership must offer the cached reader the hot path uses');
  assert.equal(state.ownership.ownedIndex('p1'), state.ownership.ownedIndex('p1'), 'the index is the same array while nothing moves');
  const before = state.ownership.ownedIndex('p1');
  const free = expansionCandidates({ map: state.map, ownership: state.ownership, playerId: 'p1' })[0];
  assert.equal(state.ownership.claim(free, 'p1', state.map).ok, true);
  const after = state.ownership.ownedIndex('p1');
  assert.equal(after.length, before.length + 1, 'a claim must rebuild the index rather than serve a stale one');
});
