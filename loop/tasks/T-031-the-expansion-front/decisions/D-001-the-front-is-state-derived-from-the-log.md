# D-001 - The front is state derived from (seed, log, tick), and the replay proves it

Status: PROPOSED
Decided by: architect

Reason: the front's target, its ratio, its queue and its remaining budget are all consequences of the orders the player
sent and the tick the engine reached. Storing them in the byte form would give the same fact two homes, and the byte form
would then be a second source of truth that a replay has to agree with rather than the thing a replay is checked against.

So `state.front[playerId]` holds them, they are rebuilt from `(seed, log, tick)` exactly as T-029's muster pool and centre
are, and `tests/unit/front-replay.test.mjs` replays a log from its seed in a fresh state and compares the front at every
tick: the target, the ratio, the captured tiles and the queue's contents. A queue that diverges while the captured tiles
agree is a heap bug; a captured set that diverges is a rule bug. The test reports which.

Alternatives considered: **(a) put the queue in the byte form** - rejected: it is a working set, not a decision, and it
would make every byte-form fixture carry hundreds of entries that say nothing about the match; **(b) keep the front's
target in the command log only and rebuild the queue lazily on read** - rejected: the queue's contents at a tick are what
the budget drained, so rebuilding it lazily would reproduce the entries but not the order they were taken in, which is the
one thing the front's determinism rests on.

Consequences: `src/core/serialize.mjs` is untouched this stage, and the replay test is the proof rather than the byte
form.
