# Hex density measurement scripts

Place this directory at `scripts/bench/` in the repo (any location works if the
`../src/` prefix in the imports is adjusted). They import the real engine
modules; nothing is re-implemented and no engine file is touched.

- `bench2.mjs`   five clocks per density + change matrix + per-command-type split
- `counters2.mjs` cell reads / ownership calls per tick case (instrumented facades)
- `expand1.mjs`  one accepted expand command per density, with owned-cell counts
- `scene3.mjs`   buildScene total, drawn cells, sort-only share, end-step only
- `tick.mjs`     the real tick: AI order set replayed on a fresh state per rep
- `nations.mjs`  end-step cell reads against nation count at fixed size
- `decide1.mjs`  decide() cost at one size (w h on the command line)

Run: `node scripts/bench/tick.mjs 80 50 2` (width height nations).
Node 22, no dependencies. Times are Node on the machine that runs them, no DOM.
