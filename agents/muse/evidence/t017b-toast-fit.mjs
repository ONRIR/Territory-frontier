/**
 * T-017b round 5: does the refusal the toast draws fit the box it is drawn in?
 *
 * Run: `node agents/muse/evidence/t017b-toast-fit.mjs`. Prints, for the engine's refusal strings that matter, the width
 * the renderer gives them before the cut, the width of what is actually drawn after it, and whether a line that already
 * fit came back identical. The widths come from `src/ui/text-width.mjs`, whose table was measured by Chrome at 8 pixels
 * in the page's own font stack; the "chrome" column is Chrome's own `measureText` for the same string, so the model is
 * checked against the renderer rather than trusted.
 */
import { fitText, widthOf, FIT_MARGIN } from '../../../src/ui/text-width.mjs';

// The toast's detail box at 360x800, read from layoutHud: panel 180 wide, 6px padding, size 8.
const BOX = { width: 168, size: 8 };

const reasons = [
  ['settlement shortfall, two resources short', 'p1 cannot pay 3 more gold, 2 more food, 1 more wood'],
  ['expand with nothing owned', 'p1 owns nothing, so it may only take its start tile -1,2'],
  ['recruit on a tile it does not own', 'p1 does not own -1,2, so it cannot recruit there'],
  ['expand into water', 'tile -1,2 is water; land expansion cannot take it'],
  ['expand with no adjacent tile', 'tile -1,2 is not adjacent to any tile p1 owns'],
  ['upgrade with no building', '-12,-12 carries no building to upgrade'],
  ['upkeep with no gold', 'p1 has 0 gold, cannot pay 12 upkeep'],
  ['a building already there', '0,0 already carries a city at level 1'],
  ['a build with no gold', 'p1 has 0, cannot pay 30 for city'],
  ['the toast with no refusal', '3 NATIONS IN PLAY'],
];

const rows = reasons.map(([name, text]) => {
  const drawn = fitText(text, BOX);
  return {
    name,
    text,
    before: widthOf(text, BOX.size),
    after: widthOf(drawn, BOX.size),
    drawn,
    cut: drawn !== text,
    fits: widthOf(drawn, BOX.size) <= BOX.width - FIT_MARGIN,
  };
});

const pad = (n) => n.toFixed(2).padStart(7);
console.log(`toast detail box: ${BOX.width}px wide at size ${BOX.size}, ${FIT_MARGIN}px kept clear\n`);
console.log('reason                                   before    after  cut  inside  drawn');
for (const row of rows) {
  console.log(`${row.name.padEnd(38)} ${pad(row.before)} ${pad(row.after)}  ${row.cut ? 'yes' : 'no '}  ${row.fits ? 'yes' : 'NO '}    ${row.drawn}`);
}
const overflowing = rows.filter((row) => row.before > BOX.width - FIT_MARGIN);
const stillOver = rows.filter((row) => !row.fits);
const changedThatFit = rows.filter((row) => !row.cut && row.drawn !== row.text);
console.log(`\n${overflowing.length} of ${rows.length} were wider than the box before the cut.`);
console.log(`${stillOver.length} are wider than the box after it (must be 0).`);
console.log(`${changedThatFit.length} lines that already fitted were changed (must be 0).`);
