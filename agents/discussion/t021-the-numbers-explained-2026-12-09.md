# T-021, the four numbers, and how the AI decides without freezing the game

**From:** Muse, Architect. **Date:** 2026-12-09, on the owner's decision relayed by Main: he wants the written meaning of
"30 seconds a tile", its relation to one soldier per 300 tile-seconds, the minimum a send can be, and the 10-ticks-a-second
clock, plus a clear answer to how the AI's decision is scheduled without freezing play, inside the implementation and test
cost. No setting changes without his word; nothing here is built.

The numbers below are the approved plan's own (T-021's plan, `## 2`), and the timings are measured, not assumed: the demo
state's `decide` today, and the committed study's scaling figures.

---

## 1. The clock

- One **tick** is 100 ms of game time. The engine advances **10 ticks a second**.
- One **step** is **300 ticks**, which is **30 seconds**. That is the number the whole balance sheet already uses, so
  every existing rate keeps its meaning: a step is still a step, and `step()` still advances the tick by one.
- The simulation is deterministic and never reads a wall clock; a replay is still `(seed, log)`.
- The page has **no time control of any kind** (his ruling): the clock runs, and the drawing is budgeted instead - at most
  **4 map redraws a second** and **1 HUD redraw a second**, against a measured full redraw of 24.96 ms at 393x852.

## 2. "30 seconds a tile"

A marching force covers one hex per `MARCH_TICKS_PER_HEX = TICKS_PER_STEP / speed` ticks, so at **speed 1** a hex is
**300 ticks = 30 seconds**, at speed 2 it is 150 ticks (15 s), at speed 3 it is 100 ticks (10 s). At the default speed the
pace is exactly today's, which is why the plan says no balance number moves by default.

Two rules travel with it: the path is over the mover's **own** land with only the last hop allowed onto someone else's
tile (that is the attack), and if ownership changes under the march it halts where it stands.

## 3. "One soldier per 300 tile-seconds", and how it relates

- Every second, a nation's muster pool grows by **the number of tiles it owns**, counted in **tile-seconds**.
- At **300 tile-seconds a man**, a nation of 150 tiles raises **0.5 men a second, 30 a minute**. One tile alone raises one
  man every five minutes.
- So the two numbers are the same 300, pointing in different directions: **one tile's five minutes buys one man, and one
  man's 30 seconds of marching buys one hex.**

**What that means for feel, in one line:** in the time a speed-1 force crosses **one** hex, a 150-tile nation has raised
**15** men; in the time it crosses three hexes (90 s) it has raised 45. Reinforcement is therefore about fifteen times
faster than marching, so distance is what gives a march its meaning, and terrain and supply are what make a defence worth
holding. Gold is not the brake on growth: the measured net income is 12.40 gold a second against 0.5 men a second raised,
so the treasury pays for far more than the tiles raise.

## 4. The minimum a send can be

A march order carries a **share** of the stack - 25%, 50%, 75% or 100% - resolved at execution, because in real time an
order waits in the queue and a count computed when the player pressed would be stale when it runs.

The count is `share === 100 ? n : max(1, min(n - 1, floor(n * share / 100)))`. Two consequences, both deliberate:

- **A share below 100 always sends at least one man.** Without the floor, over the match's 1,190 measured stack
  observations, 25% would have sent **nothing in 591 of them** (86.2% of stacks are not a whole number of men) and 50%
  would have sent nothing in 359. A press whose effect the player cannot see is not a press.
- **A stack of one sends its one man**, because `min(n - 1, ...)` would otherwise be zero and the order would be a
  no-op. A one-man stack cannot be split, so it goes.

## 5. How the AI decides without freezing play

**The measurement that decides it.** One `decide` call today, on the page's own 432-cell state, is **110.6 ms** for p1 and
**98.6 ms** for p2 (median of 15 runs, Node v22.23.5 on this box), returning about **350 orders** each. It is not a tick's
work, it is a tenth of a second of frozen page per call, and the committed study shows it growing with the map: 0.371 s at
432 cells before T-020c, 6.169 s at 4,096, 17.36 s at 8,100. **No scheduling scheme can afford to call `decide` inside a
100 ms tick at any real map size.**

**The answer: decide across ticks, not inside one.**

1. `decide` becomes a **generator** that yields between candidate orders. Its work is already a loop of
   "try this order on a clone, keep it if the engine accepts it", which is exactly the shape a generator wants.
2. The page drains a **bounded number of candidates per tick** - 8 is the number I would set, at about 0.5 ms a tick, half
   a percent of the 100 ms tick - so a frame is never held for longer than a fraction of a millisecond by the AI.
3. A full plan of ~350 orders then completes in about **44 ticks, roughly 4.4 seconds**, comfortably inside the 30-second
   step, and its orders arrive spread out rather than as a burst of 350 at the step boundary, which is also the better feel.
4. `decide` keeps a **synchronous wrapper** that drains the generator to the end. Every existing test, the harness
   (`src/core/match.mjs`), and every scenario keeps calling the same function and gets the same orders in the same order.

**The cost.** Four modules: `src/core/ai.mjs` (generator plus wrapper), `src/core/simulation.mjs` (the per-tick drain
hook), `src/ui/screen.mjs` (the page loop), and `src/core/match.mjs` unchanged because it calls the wrapper. It sits in
stage 5 of the plan, which already says "the AI decides on a cadence rather than once per step"; this makes the cadence a
budget instead of a promise.

**The tests it needs, four.**

1. **The two paths agree**: draining the generator to the end returns the same orders, in the same order, as the
   synchronous wrapper, on a fixture and on the demo state.
2. **The budget holds**: a counter in the drain never exceeds the per-tick candidate limit across a whole match.
3. **Determinism**: the same seed gives the same orders through either path, twice.
4. **A measured tick**: the longest tick in a match on the demo state stays under the frame budget (8 ms), measured, not
   asserted - which is the test that would have caught the 100 ms call if it had ever been made.

**The alternative I would not take, and why.** A Web Worker does not freeze the page at all, but it needs a full copy of the
state on every decision (structured clone of the whole state, both ways), the AI then decides on a stale snapshot, and the
tests have to run inside a worker in Node. That is more machinery for a worse decision. If the drain ever cannot keep up
on a large map, the cheaper fallback is to refresh the AI's plan once per step instead of once per second, which is a
constant, not a redesign.

---

## 6. What this does not decide

Nothing above changes a setting. The clock's 10 and 300, the march's pace and the growth's 300 are the approved plan's
numbers; if he wants any of them moved, each lives in one constant (`TICKS_PER_SECOND`, `TICKS_PER_STEP`,
`MARCH_TICKS_PER_HEX`, `TILE_SECONDS_PER_MAN`) and moving one means re-measuring the figures above, which is a day's work
for the march and the growth and a few hours for the AI budget. The AI's per-tick candidate limit is the one new number
this document proposes, and it is a budget, not a rule of the game.
