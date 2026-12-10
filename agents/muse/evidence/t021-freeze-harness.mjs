/**
 * T-021's freeze harness: the measurement the owner asked for, written once so the page and a Node run cannot measure
 * different things.
 *
 * His conditions of 2026-12-09 fix what this has to do. 432 and 4,000 cells, one nation and two, the AI's decision and
 * the drawing in the same loop, the longest gap between two frames, the decision's own time, the drawing's own time,
 * the engine at the branch's own commit, and no second thread and no other device that would hide what running it
 * directly costs. So the harness takes the frame clock and the engine as arguments and does nothing clever with
 * either: one frame, one drawing, one decision per nation, one step, in that order, on whatever thread called it.
 *
 * Nothing here reads `src/`. The engine arrives as `engine: { createState, decide, step }`, which is what lets the
 * page and a Node run share this file verbatim: the page inlines it next to the engine, and the Node run imports both.
 *
 * The state is the bench's own preparation (`loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs`):
 * seed 7, budget 150, 28% of the land claimed per nation, no AI in the preparation, a fresh state per case. The owner
 * asked for the same generation seed and the same ownership distribution as the numbers already on the record, so this
 * is that preparation and not a new one.
 *
 * What a row means, kept apart as the plan's section 2.5 requires:
 *   gap       - the wall clock between one frame's start and the next frame's start. `drawOnly` frames drew and did
 *               nothing else; `ai` frames drew, decided and stepped. The longest `ai` gap is the freeze he asked about.
 *   decision  - one `decide` call per nation, timed on its own. `total` is the pair, which is one loop block when both
 *               nations decide in the same frame, as `src/core/match.mjs` does it.
 *   draw      - one full screen draw: the snapshot, the layout, the camera, the scene, the overlay and the bytes.
 *   apply     - `step` with the orders the decision produced, which is what the next frame pays before it draws.
 */

/** The bench's constants, unchanged. */
export const SEED = 7;
export const BUDGET = 150;
export const LAND_SHARE = 0.28;

/**
 * The four cases the owner named. `nations: 1` claims one nation's share and leaves the rest of the land unowned, which
 * is the single-nation comparison the equal 16,000-cell row used; `nations: 2` is the pair the loop really runs.
 */
export const CASES = Object.freeze([
  Object.freeze({
    id: '432-one', label: '432 / one nation', width: 24, height: 18, nations: 1, warmFrames: 16, cycles: 3,
  }),
  Object.freeze({
    id: '432-two', label: '432 / two nations', width: 24, height: 18, nations: 2, warmFrames: 16, cycles: 3,
  }),
  Object.freeze({
    id: '4000-one', label: '4,000 / one nation', width: 80, height: 50, nations: 1, warmFrames: 6, cycles: 2,
  }),
  Object.freeze({
    id: '4000-two', label: '4,000 / two nations', width: 80, height: 50, nations: 2, warmFrames: 6, cycles: 2,
  }),
]);

/** The nation ids a case uses, in the order the loop decides them. */
export function playersOf(config) {
  return Array.from({ length: config.nations }, (_, index) => `p${index + 1}`);
}

/**
 * The bench's prepared state for one case, and the shape it ended up with so a reader can see what was measured.
 *
 * The claim walks the land in map order: the first nation takes the first 28% of it, the second takes the next 28% from
 * where the first stopped, which is the bench's split and the reason the two nations do not overlap.
 */
export function prepState(createState, config) {
  const players = playersOf(config);
  const state = createState({
    width: config.width, height: config.height, seed: SEED, players, budget: BUDGET,
  });
  const land = [...state.map.tiles.values()].filter((tile) => tile.terrain !== 'water');
  const cap = Math.floor(land.length * LAND_SHARE);
  const firstEnd = Math.min(land.length, cap * 2);
  let claimedFirst = 0;
  let claimedSecond = 0;
  for (const tile of land.slice(0, firstEnd)) {
    if (claimedFirst >= cap) break;
    if (state.ownership.claim(tile, 'p1', state.map).ok) claimedFirst += 1;
  }
  if (players.length > 1) {
    for (const tile of land.slice(firstEnd)) {
      if (claimedSecond >= cap) break;
      if (state.ownership.claim(tile, 'p2', state.map).ok) claimedSecond += 1;
    }
  }
  return {
    state,
    shape: {
      tiles: state.map.tiles.size,
      land: land.length,
      claimed: { p1: claimedFirst, p2: players.length > 1 ? claimedSecond : 0 },
    },
  };
}

/** Rounded to hundredths, so a report row reads as a number and not as float noise. */
export function round(value, places = 2) {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

/**
 * One column of numbers: how many, the median, the 95th percentile and the worst.
 *
 * The median is the middle value and the 95th is the value at the nearest rank below the top, both taken from the
 * sorted sample; with a handful of frames the worst value is the honest headline and the median is what a player feels
 * most of the time, so both are kept and neither is derived from the other.
 */
export function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return { n: 0, median: 0, p95: 0, max: 0 };
  const at = (share) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(share * (sorted.length - 1))))];
  return {
    n: sorted.length,
    median: round(at(0.5)),
    p95: round(at(0.95)),
    max: round(sorted[sorted.length - 1]),
  };
}

/**
 * Run one case and return its numbers.
 *
 * `frame()` resolves at the next frame's start and `now()` is that same clock, so a gap is measured between frame
 * starts and includes everything the previous frame did. Each frame is tagged with the work it did before the gap that
 * follows it, which is how a `drawOnly` baseline and an `ai` frame stay apart instead of being averaged together.
 *
 * `cycles` decisions are run, not one: a single decision can land on a lucky frame, and more than one lets the worst
 * gap show. The state carries forward between cycles through `step`, so the second decision sees the world the first
 * one made, and each cycle's own numbers are kept - which matters, because a decision on the bench's fresh state and a
 * decision on the state the previous decision produced are not the same measurement.
 */
export async function runCase({
  config, engine, frame, now, draw, cycles = config.cycles ?? 3,
}) {
  const { state: prepared, shape } = prepState(engine.createState, config);
  let state = prepared;
  const gaps = { drawOnly: [], ai: [] };
  const draws = { drawOnly: [], ai: [] };
  const decisions = [];
  const applies = [];
  const perCycle = [];
  let offered = 0;
  let accepted = 0;
  let previous = null;

  const startFrame = async (phase) => {
    await frame();
    const at = now();
    if (previous) gaps[previous.phase].push(at - previous.t);
    previous = { t: at, phase };
    return at;
  };

  for (let index = 0; index < config.warmFrames; index += 1) {
    await startFrame('drawOnly');
    const began = now();
    draw(state);
    draws.drawOnly.push(now() - began);
  }

  for (let cycle = 0; cycle < cycles; cycle += 1) {
    await startFrame('ai');
    const drew = now();
    draw(state);
    draws.ai.push(now() - drew);

    const decideBegan = now();
    const first = engine.decide(state, 'p1', SEED, []);
    const firstEnd = now();
    let second = [];
    let secondEnd = firstEnd;
    if (config.nations > 1) {
      second = engine.decide(state, 'p2', SEED, first);
      secondEnd = now();
    }
    decisions.push({
      p1: firstEnd - decideBegan,
      p2: config.nations > 1 ? secondEnd - firstEnd : 0,
      total: secondEnd - decideBegan,
    });

    const commands = [...first, ...second];
    offered += commands.length;
    const stepBegan = now();
    const stepped = engine.step({ state, commands });
    state = stepped.state;
    const stepTook = now() - stepBegan;
    applies.push(stepTook);
    const ok = stepped.outcomes.filter((outcome) => outcome.ok).length;
    accepted += ok;
    perCycle.push({
      cycle: cycle + 1,
      p1: round(firstEnd - decideBegan),
      p2: config.nations > 1 ? round(secondEnd - firstEnd) : 0,
      total: round(secondEnd - decideBegan),
      orders: commands.length,
      accepted: ok,
      step: round(stepTook),
      owned: state.ownership.entries().length,
    });
  }

  // One more frame, doing nothing, so the last cycle's own gap is recorded rather than left as the loop's exit.
  await startFrame('ai');

  return {
    id: config.id,
    label: config.label,
    nations: config.nations,
    shape,
    gap: { drawOnly: stats(gaps.drawOnly), ai: stats(gaps.ai) },
    draw: { drawOnly: stats(draws.drawOnly), ai: stats(draws.ai) },
    decision: {
      p1: stats(decisions.map((entry) => entry.p1)),
      p2: config.nations > 1 ? stats(decisions.map((entry) => entry.p2)) : { n: 0, median: 0, p95: 0, max: 0 },
      total: stats(decisions.map((entry) => entry.total)),
    },
    apply: stats(applies),
    commands: { offered, accepted },
    cycles: perCycle,
  };
}

/**
 * The number a player would call the freeze: the longest stretch between two frames in which the game was doing its
 * work. Zero cycles means nothing was measured, and a zero here is reported as a zero rather than hidden.
 */
export function longestBlock(row) {
  return row.gap.ai.max;
}
