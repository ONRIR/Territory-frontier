# D-002 - A share is resolved at execution, and a share below 100 sends at least one man

**Decision.** A move names `share` (25, 50, 75, 100), and the count is computed when the order executes:
`count = share === 100 ? n : max(1, min(n - 1, floor(n * share / 100)))`. A stack of one sends its one man.

**Why.** In real time an order waits in the queue across ticks. A count computed when the player pressed is stale when
it runs, and the log would stop reproducing the match, which breaks the replay property the engine already has (D-003).
The floor of one is measured, not chosen: over the match's 1190 stack observations, 591 stacks would send nothing at
25%, 359 at 50% and 359 at 75%. A press whose effect the player cannot see is a bug in the feel, which is the whole
point of the task.

**The alternative rejected.** Carrying both a count and a share was rejected: a line with both is read two ways, so the
log refuses it rather than picking one.

**What would make this wrong.** If the owner wants a share that can send nothing at a tiny stack - a deliberate "hold
position" - the floor is one comparison and can be removed, and the measurement above says exactly what it would cost.
