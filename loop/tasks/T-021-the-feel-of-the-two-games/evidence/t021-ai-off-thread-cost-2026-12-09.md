# T-021: what it costs to run the AI's decision alongside the clock

Measured on 2026-12-09 in this sandbox with
`loop/tasks/T-021-the-feel-of-the-two-games/evidence/t021-ai-off-thread-cost.mjs`
(five reps per size, median reported, two nations, seed 7, budget 150, 56% of land pre-claimed).

The clock T-021 proposes runs at **10 ticks a second**, so the page has **100 ms a frame** for drawing, presses and
everything else. A `decide()` call at 4,000 cells is **3.794 s** by the ten-rep measurement (`3ec714b`, this box). It
cannot run on the page's thread. This note prices the two ways of getting it off, and says which one.

## 1. The hand-off, measured

| cells | orders in the game | state, canonical bytes | `serializeState` | orders as JSON | orders, JSON ms | replay to the same state |
| --- | --- | --- | --- | --- | --- | --- |
| 4,000 | 54 | 99,989 (98 KB) | 4.23 ms | 3,162 B | 0.02 ms | **54.46 ms** |
| 8,000 | 78 | 200,637 (196 KB) | 7.02 ms | 4,379 B | 0.04 ms | **77.15 ms** |
| 16,000 | 93 | 405,269 (396 KB) | 12.85 ms | 5,260 B | 0.05 ms | **201.23 ms** |

Two facts from the tree decide the shape of the hand-off, not taste:

1. **The state is not plain data.** It holds `Map`s, so `JSON.stringify(state)` does not describe it. `serializeState`
   (`src/core/serialize.mjs:54`) writes canonical bytes and **nothing in the tree reads them back**. Sending the state to
   a worker therefore costs a new deserialiser in `src/`, which no stage of the arc counts.
2. **The engine is deterministic and the orders are the whole history.** A worker given the seed and the orders replays to
   exactly the state the page holds, and the orders are 3.2-5.3 KB of plain JSON at every size tested.

So the state does not need to cross the boundary at all. The replay is **54 ms at 4,000 cells** and happens **once**, when
the worker starts, not once per decision. After that a committed order is about 50 bytes across.

## 2. The four shapes, priced

**(a) A worker that mirrors the state, with orders crossing.** Recommended. The worker replays once at start (54 ms at
4,000 cells), then holds its own copy of the state, applies each committed order as the page does, and runs `decide()`
when asked. Nothing large crosses the boundary, and per-decision hand-off cost is **about 0.1% of one decide**. The same
`ai.mjs` and `simulation.mjs` run on the worker, so the AI's behaviour is unchanged by construction - it is the same code
on another thread.

**(b) A worker that is sent the state for each decision.** `serializeState` is **4.23 ms at 4,000 cells, 12.85 ms at
16,000** - up to 13% of one frame budget, spent every hand-off - and it needs a deserialiser that does not exist. More
code and more per-frame cost than (a) for the same result. Not recommended.

**(c) A sliced `decide()` on the page's thread.** No hand-off, but the 3.794 s is spent in 100 ms slices, so the AI's turn
takes **about 38 frames** of page-thread work with the expansion scan (66.2% of a decide) still interleaved with the
24.96 ms redraws. It also needs `decide()` made re-entrant, which is a change to `ai.mjs` that no stage counts, and it puts
a half-finished decision in the state between frames. More risk than (a) and it does not remove the work from the page.

**(d) A coarser cadence - decide once every N ticks, or on a slower clock.** This changes what the AI does, which the
owner's instruction forbids any performance work from doing. Ruled out.

## 3. What the worker does and does not buy

**It buys the freeze.** Drawing and press handling stay on the page's thread and keep running while the worker thinks. A
press during an in-flight decision lands; the world does not stop.

**It does not buy the wait.** The AI's answer still takes 3.794 s at 4,000 cells. With the worker the game stays smooth
and the two nations visibly do nothing for 3.8 s. That wait is the expansion candidate scan - 66.2% of a decide - and it
is the subject of the separate performance task, not of T-021.

## 4. The cost, in T-021's terms

- One replay at worker start: **54.46 ms at 4,000 cells**, 77.15 ms at 8,000, 201.23 ms at 16,000 (this box). Paid once.
- Per hand-off after that: an order, roughly 50 bytes, and a message dispatch. **No measured figure above 0.05 ms.**
- New code in `src/`: one worker entry point that imports the same `decide`/`step`, and a message pair. No deserialiser.
- One planned test: with a decision in flight, a press is accepted and the render counter keeps advancing. That test can
  fail - on today's code the page is frozen for the whole decide - so it is a real test and belongs in T-021's stage tests.

## 5. What this note does not claim

It does not measure a browser `Worker`, only the hand-off payloads a browser worker would carry; the browser's own message
cost is not measured here and the replay figures are this sandbox's, which runs about 1.6x slower than the 2026-12-07 box.
It does not re-derive the 3.794 s or the 66.2% split; those are `3ec714b` and the profile at `b0c920a`.
