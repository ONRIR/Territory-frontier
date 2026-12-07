/**
 * T-021's re-baselined criteria, checked against the files themselves.
 *
 * Run from the repository root:
 *   node agents/muse/evidence/t021-criteria.mjs
 *
 * The plan says 14 existing criteria would have to be re-baselined. This script is the claim's own check:
 * every criterion it names must exist in that task's `acceptance.md`, the count is the length of the list,
 * and the denominator is every criterion in the eight files that own them. A name that does not exist, or a
 * file that does not, exits non-zero.
 */

import { readFileSync } from 'node:fs';

/** task id, criterion letter, and why real time, a share or per-second growth moves it. */
const REBASELINED = [
  ['T-003-screen-hud', 'A6', 'the card prints INCOME/TURN; the income it prints becomes a per-second rate'],
  ['T-003-screen-hud', 'A10', 'the strip carries a turn number and two next-turn controls; real time has a clock and no turn'],
  ['T-011-step-engine', 'A1', 'a step advances the tick by exactly one; the clock advances one tick per tick and a step is the settlement window'],
  ['T-011-step-engine', 'A3', 'the log round-trips through its own serialisation; its lines gain a tick stamp and a share in place of a count'],
  ['T-013-ai-nation', 'A3', 'the AI reaches an ending within the step limit; the limit becomes a match clock and the AI decides on a cadence'],
  ['T-013-ai-nation', 'A4', 'the treasury is never negative at any step; settlement happens every second, so the invariant is stated per settlement'],
  ['T-014-playable-screen', 'A2', 'the next-turn command advances the tick by exactly one; there is no next-turn command'],
  ['T-014-playable-screen', 'A6', 'a match not decided within the step limit ends as a draw; the limit is time'],
  ['T-015-double-upkeep', 'A1', 'after an end-step the ledger moves by exactly the net the step reports; settlements happen on the clock'],
  ['T-015-double-upkeep', 'A2', "the chip's delta, the card's INCOME/TURN and the ledger are one number; the number becomes a rate"],
  ['T-015-double-upkeep', 'A3', 'the invariant holds at every step of a multi-step run; it holds at every settlement of a run'],
  ['T-016-a4-checks-every-box', 'A4', 'the chip delta follows an accepted end-step; no command ends a step'],
  ['T-017b-the-page-listens-and-plays', 'A2', 'End turn, build and expand work from a press; end turn is gone and the press issues a march'],
  ['T-018-churn-and-stalemate', 'A2', 'three of four seeds decide inside the step limit; the limit is time and the churn rule changes under real time'],
];

const CRITERION = /^- \[.\] \*\*(A\d+)\*\*/gm;

let failures = 0;
let total = 0;
const tasks = [...new Set(REBASELINED.map(([task]) => task))];

console.log('task                                  criteria   re-baselined');
for (const task of tasks) {
  const path = `loop/tasks/${task}/acceptance.md`;
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    console.log(`${task.padEnd(38)}FILE MISSING`);
    failures += 1;
    continue;
  }
  const present = [...text.matchAll(CRITERION)].map((m) => m[1]);
  total += present.length;
  const named = REBASELINED.filter(([t]) => t === task).map(([, c]) => c);
  const missing = named.filter((c) => !present.includes(c));
  if (missing.length > 0) failures += missing.length;
  console.log(`${task.padEnd(38)}${String(present.length).padStart(8)}${String(named.length).padStart(14)}`
    + (missing.length ? `   MISSING: ${missing.join(', ')}` : ''));
}

console.log(`\nre-baselined: ${REBASELINED.length} criteria in ${tasks.length} tasks, of ${total} criteria in those files`);
for (const [task, criterion, why] of REBASELINED) console.log(`  ${task} ${criterion} - ${why}`);
if (failures > 0) {
  console.error(`\n${failures} named criteria or files do not exist`);
  process.exit(1);
}
