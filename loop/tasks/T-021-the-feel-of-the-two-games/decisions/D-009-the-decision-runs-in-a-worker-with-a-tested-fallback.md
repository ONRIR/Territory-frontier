# D-009 - the AI's decision runs in a worker, and the synchronous call stays as a tested fallback

Status: PROPOSED
Decided by: architect

Reason: the owner's fourth point of 2026-12-10 is that the decision must not run on the render thread, by a worker or a
split, with the worst case measured and the machine named. The measurement decides which: on Node v22.23.5, 1 vCPU, on
2026-12-10, one decision at 4,000 cells costs **138 ms** on the bench's fresh state and **4,834 ms** on the state the AI's
own 738 expand orders produced a cycle earlier (16,600 ms by the third cycle of a longer run), because the decision's cost
follows the tiles the nation owns rather than the size of the map. A split over ticks would have to spread four seconds of
work across a 100 ms tick budget, which is 40 ticks of deferral and a decision that answers a world 4 seconds old; a worker
answers in the same wall time without blocking a frame. So: a worker, and the split is not built.

His second condition of 2026-12-10 puts the cadence in words the plan repeats: the decision runs **once every few seconds,
in a worker, nation by nation, not on every tick**. Ten ticks a second and none of them is a decision; `ai-worker.mjs`
takes one nation per message, so the two never share a block; and how often it runs is `AI_DECISION_SECONDS`, whose floor
the measurement sets - 246 ms on the fresh state at 3,888 cells and 3.4 to 5.5 seconds once the AI's own orders have grown
the nation, so a nation cannot decide more often than every few seconds and the 30-second cycle is the cadence in force
until the owner moves the dial.

`decide` is already a pure function of a state and a seed, so what travels is a clone of the state and what comes back is
an order set that the next `step` applies and validates exactly as it validates a command from a player. Three small
modules: `ai-request.mjs` (the message shape, pure, so both paths cannot disagree about it), `ai-worker.mjs` (the worker's
entry, one request in, one order set out) and `ui/ai-offthread.mjs` (the page's side: build the worker, fall back, and say
which one ran).

Two things had to be checked before choosing a worker, and both were: a worker built from a Blob of the page's own inlined
engine constructs and answers from a `file://` page (`blob-ok 42`, Chrome 157 headless, 2026-12-10), which matters because
the owner's page opens from a file manager with no server (D-006 of T-014); and the same call must produce the same orders
when it runs on the main thread, which is a test rather than a hope - the worker path and the fallback path are each run
against one state and seed and compared to `decide`'s own answer.

Alternatives considered: **(a) a split over ticks** - the owner allowed it, and the measurement above is why it is not
chosen: a four-second decision cannot be spread over a 100 ms budget without answering a stale world, and the per-tick
candidate cap it needs is a second balance rule nobody has judged. **(b) a worker only, with no fallback** - rejected: a
browser that refuses a Blob worker would give a page where the AI never decides, and the owner tests on one phone whose
behaviour I cannot promise. **(c) `requestIdleCallback` or `setTimeout` chunks** - rejected: both run on the same thread,
so the freeze stays and only its shape changes.

Consequences: the engine keeps a synchronous `decide`, and the tests keep calling it directly, so nothing in `tests/` needs
a thread. The page gains one asynchronous boundary, which means the orders for a cycle land a frame or two after the
decision started rather than inside the frame; the AI's cycle is 30 seconds, so a decision that takes five is still inside
it. A worker that dies leaves the fallback, and the measurement's report says which path produced each number, so a slow
phone number is never ambiguous about what ran.
