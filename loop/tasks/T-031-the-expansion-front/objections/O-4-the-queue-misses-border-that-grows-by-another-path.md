# O-4 - The queue is filled incrementally from the front's own captures, and `expand` still grows the border

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: 3.2 says a hex joins the queue when it is unowned land on the nation's border, and "when a hex is captured, its
neighbours join, and no other tile is rescanned". That assumes the front is the only thing that grows the nation's border.
It is not: `expand` still buys tiles with gold in this stage (the plan keeps `src/core/expansion.mjs` untouched and says so
in section 5), the AI still issues `expand` orders (`src/core/ai.mjs:352`), and the engine still applies them
(`src/core/simulation.mjs:65`). A tile bought with gold beside the front's border adds neighbours the front never pushes,
so the front can sit idle next to hexes it should be taking, and the more the AI buys the worse it gets. The stage-1 test is
"one nation, no opponent", which does not rule the AI's own `expand` orders out, so the gap would not show in the tests -
it would show in the demo, as a front that stops.

Evidence: `src/core/ai.mjs:352` pushes `{ type: 'expand', ... }`; `src/core/simulation.mjs:65` handles it; the plan's
section 5 keeps the module; 3.2's "no other tile is rescanned" is the sentence that makes the queue stale.

Proposed fix: the engine already reports ownership changes - `createOwnership()` keeps a `version` that `claim` and
`transfer` bump (`src/core/ownership.mjs:66,81,130`). The front keeps the version it last filled against and, when it moves,
pushes the unowned neighbours of the nation's owned tiles (432 tiles in stage 1, bounded later the way 3.2 bounds the rest).
One test pins it: buy a tile with `expand` beside the border, and the hexes around it are in the queue on the next tick. If
the intent is that the front owns the only border in stage 1, then `expand` has to be off for the front's nation and the
plan has to say so - and the demo will show which one the owner gets.

## Architect response

Accepted, and the hook is the first move rather than the fallback, as Main ruled at 18:14. 3.2 now says the front keeps the
`ownership.version()` it last saw and, on a tick where the version has moved, pushes every unowned land neighbour of the
nation's own tiles - a walk of the nation's border, not of the map, on the ticks ownership actually changed. D-006 records
the design, the cost bound, the test that a tile bought by `expand` beside the front joins the queue with no front capture,
and the fallback in plain words: if the build round measures the re-push above 10% of a tick's p95, `expand` is turned off
for the front's nation and that measurement is what decides.
