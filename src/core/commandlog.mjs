/**
 * The command log (T-011, D-006).
 *
 * A log is an array of step entries, each `{ tick, commands }`. Its text form is one `step` header per
 * step and one command line per command, so two logs that mean the same thing are the same bytes.
 * `replay` takes a setup rather than a state: a replay is a claim about the seed and the log, not about
 * an object someone handed over.
 */

import { commandLine, parseCommandLine } from './commands.mjs';
import { createState, step } from './simulation.mjs';

/** The log's text form. */
export function serializeLog(log) {
  if (!Array.isArray(log)) throw new Error('a log must be an array of step entries');
  const lines = [];
  let expected = 1;
  for (const entry of log) {
    if (!entry || typeof entry !== 'object') throw new Error('a log entry must be an object');
    if (!Number.isInteger(entry.tick) || entry.tick < 1) throw new Error(`a log entry needs a positive integer tick, got ${entry.tick}`);
    // A log is a run of consecutive steps (R-1 note 1): writing a gap would produce text that
    // `parseLog` refuses, so the writer refuses it here rather than disagreeing with the reader.
    if (entry.tick !== expected) throw new Error(`a log's first step is 1 and its steps are consecutive: expected step ${expected}, got ${entry.tick}`);
    expected += 1;
    if (!Array.isArray(entry.commands)) throw new Error(`step ${entry.tick} needs an array of commands`);
    lines.push(`step ${entry.tick}`);
    for (const command of entry.commands) lines.push(commandLine(command));
  }
  return lines.join('\n');
}

/** Read the text form back. Throws on a line that is not a log - the log is data, not a guess. */
export function parseLog(text) {
  if (typeof text !== 'string') throw new Error('a log must be a string');
  const log = [];
  let current = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '') continue;
    if (line.startsWith('step ')) {
      const tick = Number(line.slice(5));
      if (!Number.isInteger(tick) || tick < 1) throw new Error(`not a step header: ${line}`);
      if (current !== null && tick !== current.tick + 1) throw new Error(`step ${tick} does not follow step ${current.tick}`);
      current = { tick, commands: [] };
      log.push(current);
      continue;
    }
    if (current === null) throw new Error(`a command before any step header: ${line}`);
    current.commands.push(parseCommandLine(line));
  }
  return log;
}

/**
 * Build a state from `setup` and apply every entry of `log` (A3). A log whose entry does not carry the
 * tick the state is about to become is refused: a log applied out of order is a bug, not a game.
 */
export function replay({ setup, log }) {
  const state = createState(setup);
  const outcomes = [];
  for (const entry of log) {
    if (entry.tick !== state.tick + 1) {
      return { ok: false, reason: `the log's step ${entry.tick} does not follow tick ${state.tick}` };
    }
    const applied = step({ state, commands: entry.commands });
    outcomes.push({ tick: applied.tick, outcomes: applied.outcomes });
  }
  return { ok: true, state, outcomes };
}
