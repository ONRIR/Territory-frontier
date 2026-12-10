# D-003 - the muster point is a command, and the AI sends it like any other order

Status: PROPOSED
Decided by: architect

Reason: the centre is player intent, so it belongs in the command list with the expands and recruits - which means it
validates, it round-trips through the log's text line, and a replay reproduces it from `(seed, log)` with nothing else.
A field the engine set for itself would be a second source of truth for a decision the player makes.

The AI has to send it, or nothing grows in the harness and A6 has nothing to compare. It sends one `muster` order on the
tile it starts from, in the same list as its other orders, and nothing more: whether the AI should move its centre later
is a question about how it plays, not about this rule, and it is not this task's.

Alternatives considered: **(a) default the centre to the start tile with no command** - rejected: a nation whose start
tile is taken would then have a centre it never chose, and the player could not move it without a command anyway;
**(b) let the AI set the centre by writing state** - rejected: that is the same field with the replay guarantee removed.

Consequences: `src/core/commands.mjs` gains a seventh type, the log's tokens move with it, and the AI's order list grows by one
order per match.
