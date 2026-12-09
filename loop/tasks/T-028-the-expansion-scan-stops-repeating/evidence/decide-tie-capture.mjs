// T-028's A4 tie fixture: a 12x8 board with one tile each, at opposite ends of the land list in map order, where the
// cheapest candidates score equal and the seeded generator therefore decides. Run against the PRE-CHANGE build.
//
//   node loop/tasks/T-028-the-expansion-scan-stops-repeating/evidence/decide-tie-capture.mjs
import { createState } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';

const SIZE = [12, 8];
const prep = () => {
  const state = createState({ width: SIZE[0], height: SIZE[1], seed: 7, players: ['p1', 'p2'], budget: 150 });
  const tiles = [...state.map.tiles.values()].filter((t) => t.terrain !== 'water').sort((a, b) => (a.q - b.q) || (a.r - b.r));
  state.ownership.claim(tiles[0], 'p1', state.map);
  state.ownership.claim(tiles[tiles.length - 1], 'p2', state.map);
  return state;
};
const out = [];
for (const seed of [1, 7, 13]) {
  const s = prep();
  const p1 = decide(s, 'p1', seed, []);
  const p2 = decide(s, 'p2', seed, p1);
  out.push({ seed, p1, p2 });
}
console.log(JSON.stringify(out));
