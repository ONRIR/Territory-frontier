# D-003 - the muster point is a command, and the match sends it like any other order

Status: PROPOSED
Decided by: architect

Reason: the centre is player intent, so it belongs in the command list with the expands and recruits - which means it
validates, it round-trips through the log's text line, and a replay reproduces it from `(seed, log)` with nothing else.
A field the engine set for itself would be a second source of truth for a decision the player makes.

Something has to send it, or nothing grows in the harness and A6 has nothing to compare. **Narrowed in the build round
(Main, 2026-12-10): the match sends it, not the AI.** `runMatch` gains a `muster` option, off by default, that puts one
`muster` order on each nation's start tile before its orders.

Why not the AI: an AI that issues the muster changes what the AI decides, and T-028's golden exists to catch exactly
that. Rewriting that golden inside a task about the economy's arithmetic would hide an AI behaviour change in the wrong
task's evidence, and a forecast that knew about the muster would break the same golden and more. An AI understanding the
muster, forecasting the men it raises and updating its own golden is its own task, with its own evidence.

**Whose decision this is.** The narrowing is Main's, the agent running the loop, taken at 17:23 EET on
2026-12-10 and recorded here as that: a decision by the operator of the loop, not the owner's and not the reviewer's. It
was not verifiable from the owner's own words because it does not come from them, and it should not be read as if it did.

Off by default: the harness's measured record (T-014's drawn set, A3) is a record of this match as it was, and a rule
added later does not silently rewrite it.

Alternatives considered: **(a) default the centre to the start tile with no command** - rejected: a nation whose start
tile is taken would then have a centre it never chose, and the player could not move it without a command anyway;
**(b) let the AI set the centre by writing state** - rejected: that is the same field with the replay guarantee removed.

Consequences: `src/core/commands.mjs` gains a seventh type and the log's tokens move with it; `src/core/match.mjs` sends
one order per nation when asked to muster; `decide` is unchanged, byte for byte.
