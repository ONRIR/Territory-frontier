const R = new URL('../../../src/core/', import.meta.url).href;
const { createState, advance } = await import(R + 'simulation.mjs');
const { decide } = await import(R + 'ai.mjs');
const { MATCH_SETUP, STEP_LIMIT } = await import(R + 'match.mjs');
const { raisedOn, menAt } = await import(R + 'muster.mjs');
const state = createState({ ...MATCH_SETUP, seed: MATCH_SETUP.seed });
const players = Object.keys(state.taxLevels);
let over = 0, inflated = 0, worst = 0;
for (let step = 0; step < STEP_LIMIT; step += 1) {
  const orders = [];
  for (const p of players) { const h = state.ownership.startOf(p); if (h && state.ownership.ownerOf(h) === p) orders.push({ type: 'muster', playerId: p, tile: { q: h.q, r: h.r } }); }
  for (const p of players) orders.push(...decide(state, p, MATCH_SETUP.seed, orders));
  advance({ state, commands: orders, ticks: 1 });
  for (const p of players) for (const t of state.ownership.ownedTiles(p)) {
    const r = raisedOn(state, p, t);
    if (r > 1) { over += 1; worst = Math.max(worst, r); }
    if ((state.musterRaised[p][`${t.q},${t.r}`] ?? 0) > menAt(state.units, p, t)) inflated += 1;
  }
}
console.log(JSON.stringify({ menAtStep40: state.units.reduce((s, u) => s + u.count, 0), tilesAboveCap: over, worst, tilesStoredAboveMen: inflated, steps: STEP_LIMIT }));
