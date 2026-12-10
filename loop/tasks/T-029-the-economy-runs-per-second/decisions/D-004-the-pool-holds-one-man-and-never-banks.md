# D-004 - the pool holds at most one man's worth, and never banks a burst

Status: PROPOSED
Decided by: architect

Reason: A5 asks for two halves at a boundary - the pool stops at one man's worth while every owned tile is full, and the
count resumes from zero when a tile frees - and the two readings of it behave differently. The pool could freeze at
whatever it held when the board filled (250 tile-seconds, say) or it could keep growing to one man's worth and stop there.
Freezing pays a nation less for the same ticks and makes the visible rule depend on when its last tile filled, which is a
fact nobody can see from the board. Growing to one man's worth and clamping there is the reading that matches A5's words
and the one an arithmetic test can pin.

So the rule is arithmetic, not prose. Let `increment = ownedTiles * MUSTER_UNITS_PER_TILE_SECOND * secondsPerTick()`.
While no owned tile has room, `counter = Math.min(counter + increment, MUSTER_UNITS_PER_MAN)`. On the tick a tile frees,
one man is raised there and paid for through the same `spend` as a recruit, then `counter = 0`. If that spend fails,
nothing is placed and the counter stays at `MUSTER_UNITS_PER_MAN` - an unaffordable man is not turned into a debt that
lands later.

The point of writing it as a `Math.min` is the test it makes possible. "No man is raised while every tile is full" is true
of an unbounded counter too, so a test of the outcome alone passes with the clamp deleted while the counter banks thousands
of tile-seconds and bursts on the first free tile - the banked pool the plan's risks section forbids, and the same class
of fault as T-021's O-7. The test therefore asserts the counter's value: it equals `MUSTER_UNITS_PER_MAN` after any number
of full ticks and never more, exactly one man appears on the tick a tile frees, the counter is 0 after that tick, and no
second man appears on the tick after it. Removing the `Math.min` must turn that red.

Alternatives considered: **(a) freeze the counter where it stands when the board fills** - rejected above: it pays less
for the same ticks and makes the rule depend on an invisible moment; **(b) no clamp, and let the pool bank** - rejected:
that is the burst A5 exists to forbid, and it would hide the cap binding behind a one-tile spree; **(c) reset the counter
to zero while full** - rejected: it throws away the fraction a nation has already earned, which is the flooring A1 rules
out.

Consequences: the ceiling is one man's worth and it binds visibly. When the cap is his cap of one a tile, a large nation
fills its board and then holds exactly one man in reserve, so the burst a full board could produce is one man, not a step's
worth.
