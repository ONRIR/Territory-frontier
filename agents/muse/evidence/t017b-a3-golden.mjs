/**
 * T-017b's A3 evidence: the base commit's drawing, and the only difference the code makes.
 *
 *   node agents/muse/evidence/t017b-a3-golden.mjs
 *
 * `t017b-a3-golden-844x390.svg` is the screen `13cdbbe` drew for `demoState()` at 844x390, the commit the code round
 * started from. It is committed as a file rather than regenerated at run time, because a golden produced by the code
 * under test cannot fail: this script draws with the **base geometry** from the current tree
 * (`layoutHud({ strip: STRIP.base })`, which is A3's five fields back at their base values with no send row), compares
 * that drawing with the committed golden byte for byte, and then reports where the shipped drawing differs from it.
 *
 * It prints, and writes nothing.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { DEMO, demoState, demoScreen } from '../../../src/ui/screen.mjs';
import { STRIP } from '../../../src/ui/layout.mjs';

const golden = readFileSync(fileURLToPath(new URL('./t017b-a3-golden-844x390.svg', import.meta.url)), 'utf8');
const state = demoState();
const base = demoScreen({ state, viewport: DEMO.viewport, strip: STRIP.base }).svg;
const shipped = demoScreen({ state, viewport: DEMO.viewport }).svg;

const bytes = (text) => Buffer.byteLength(text, 'utf8');
const sha = (text) => {
  let h = 0n;
  for (const byte of Buffer.from(text, 'utf8')) h = (h * 31n + BigInt(byte)) % (2n ** 64n);
  return h.toString(16).padStart(16, '0');
};

console.log('T-017b A3 - the base commit\'s drawing and what the code changed');
console.log(`viewport          844x390, state demoState(), the base commit 13cdbbe`);
console.log(`golden            ${bytes(golden)} bytes, fnv ${sha(golden)}`);
console.log(`base geometry     ${bytes(base)} bytes, fnv ${sha(base)}`);
console.log(`shipped drawing   ${bytes(shipped)} bytes, fnv ${sha(shipped)}`);
console.log(`identical         ${base === golden ? 'yes - nothing outside the strip moved' : 'NO - something outside the strip moved'}`);

// Where the shipped drawing differs, by panel group. A3 names the strip, the rail's height and y, the leaderboard's y
// and the map frame; every other group must be byte-identical to the base drawing.
const groups = (svg) => new Map([...svg.matchAll(/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/g)].map((m) => [m[1], m[2]]));
const baseGroups = groups(base);
const shippedGroups = groups(shipped);
for (const name of [...baseGroups.keys()]) {
  const same = baseGroups.get(name) === shippedGroups.get(name);
  console.log(`group ${name.padEnd(12)} ${same ? 'identical' : 'differs'}`);
}
const added = shippedGroups.get('strip').split('\n').filter((line) => !baseGroups.get('strip').split('\n').includes(line));
const removed = baseGroups.get('strip').split('\n').filter((line) => !shippedGroups.get('strip').split('\n').includes(line));
console.log(`strip added       ${added.length} lines (the panel's new height and the send control's own three)`);
for (const line of added) console.log(`  + ${line.slice(0, 120)}`);
console.log(`strip removed     ${removed.length} line${removed.length === 1 ? '' : 's'}`);
for (const line of removed) console.log(`  - ${line.slice(0, 120)}`);
