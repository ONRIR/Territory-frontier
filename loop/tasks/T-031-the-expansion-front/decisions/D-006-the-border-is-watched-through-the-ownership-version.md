# D-006 - The border is watched through the ownership version, not only the front's own captures

Status: PROPOSED
Decided by: architect

Reason: the queue is filled from the front's captures, and this stage keeps `expand`, which buys tiles with gold and is
still issued by the AI (`src/core/ai.mjs:352`) and applied by the engine (`src/core/simulation.mjs:65`). A tile bought that
way grows the border beside the front, and a queue that only ever hears about its own captures would sit idle next to it -
the failure a player would see first.

`createOwnership` already bumps a `version` on every change, and T-028 and T-018 both read it for exactly this reason. So the
front keeps the version it last saw for its nation, and on a tick where the version has moved it pushes every unowned land
neighbour of that nation's own tiles. The cost is a walk of the nation's own tiles and their six neighbours each, on the
ticks ownership changed and not on the others, so it is bounded by the border rather than by the map.

The alternative, written down because the reviewer offered it and it may still be the right answer if the hook measures
dear: **turn `expand` off for the front's nation** and say so in plain words. That is a behaviour change to the AI's own
orders, which is the thing T-029's D-003 was narrowed to avoid, so it is the fallback and not the first move. If the build
round measures the re-push above 10% of a tick's p95, that measurement is what decides, and it goes in this decision with
its script.

Alternatives considered: **(a) rescan the whole map every tick** - rejected: it is the walk T-028 spent a task removing, and
the version makes it unnecessary; **(b) push only the front's own captures and accept the idle front** - rejected: it makes
the demo look broken in exactly the case the owner would look at.

Consequences: `src/core/front.mjs` reads `ownership.version()` and the nation's own tiles; a test pins that a tile bought by
`expand` beside the front joins the queue on the next tick without any front capture; and the fallback is a measurement
away, not an opinion.
