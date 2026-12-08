/**
 * Draws T-025's bar golden (A-102 point 1) and writes it beside this script.
 *
 *   node tests/adversarial/goldens/make-t025-bar-golden.mjs
 *
 * The golden is committed rather than drawn at run time, because a golden produced by the code under test cannot
 * fail. `tests/adversarial/t025-bar-content.test.mjs` compares the shipped drawing with it byte for byte and checks
 * every value in it against `stocksOf`, `nationIncome` and `nationYield`, so the file pins the bar's content without
 * being the only witness to it.
 */
import { writeFileSync } from 'node:fs';
import { DEMO, demoState, demoScreen } from '../../../src/ui/screen.mjs';

const svg = demoScreen({ state: demoState(), viewport: DEMO.viewport }).svg;
writeFileSync(new URL('./t025-bar-844x390.svg', import.meta.url), svg);
console.log(`wrote t025-bar-844x390.svg, ${svg.length} bytes`);
