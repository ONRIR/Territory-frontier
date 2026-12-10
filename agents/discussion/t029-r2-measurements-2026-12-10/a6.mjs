import { createState } from '/home/sandbox/Territory-frontier/.worktrees/reviewer/src/core/simulation.mjs';
import { decide } from '/home/sandbox/Territory-frontier/.worktrees/reviewer/src/core/ai.mjs';
import { MATCH_SETUP, STEP_LIMIT } from '/home/sandbox/Territory-frontier/.worktrees/reviewer/src/core/match.mjs';
import { advance } from '/home/sandbox/Territory-frontier/.worktrees/reviewer/src/core/simulation.mjs';
import { STEP_SECONDS } from '/home/sandbox/Territory-frontier/.worktrees/reviewer/src/core/clock.mjs';
function play({ seed = MATCH_SETUP.seed, steps = STEP_LIMIT, muster = true } = {}) {
  const state = createState({ ...MATCH_SETUP, seed });
  const players = Object.keys(state.taxLevels);
  const gold = []; let lowest = Object.fromEntries(players.map((p) => [p, state.ledger.balanceOf(p)]));
  for (let i = 0; i < steps; i += 1) {
    const orders = [];
    if (muster) for (const p of players) { const h = state.ownership.startOf(p); if (h && state.ownership.ownerOf(h) === p) orders.push({ type: 'muster', playerId: p, tile: { q: h.q, r: h.r } }); }
    for (const p of players) orders.push(...decide(state, p, seed, orders));
    advance({ state, commands: orders, ticks: 1 });
    const g = Object.fromEntries(players.map((p) => [p, state.ledger.balanceOf(p)]));
    for (const p of players) lowest[p] = Math.min(lowest[p], g[p]);
    gold.push(g);
  }
  const net = Object.fromEntries(players.map((p) => [p, gold.at(-1)[p] - MATCH_SETUP.budget]));
  return { steps: gold.length, men: state.units.reduce((s, u) => s + u.count, 0), net,
    perStep: Object.fromEntries(players.map((p) => [p, +(net[p] / gold.length).toFixed(4)])),
    perSecond: Object.fromEntries(players.map((p) => [p, +(net[p] / gold.length / STEP_SECONDS).toFixed(4)])), lowest, seed: MATCH_SETUP.seed };
}
console.log('reviewer box, candidate 99c689781a');
console.log('with the muster   ', JSON.stringify(play()));
console.log('without the muster', JSON.stringify(play({ muster: false })));
