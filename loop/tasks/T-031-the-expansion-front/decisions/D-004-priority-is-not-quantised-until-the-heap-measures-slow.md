# D-004 - Priority is not quantised until the heap measures as the bottleneck

Status: PROPOSED
Decided by: architect

Reason: the owner's rule is that no number enters a document without a script and an output behind it, and the same rule
forbids the mirror image: no optimisation enters the code because something might be slow. Quantising the priority is the
classic version of that change - it trades exactness for speed - and it is only honest if the measurement says the speed is
needed.

Measured on the architect's box, 2026-12-10 (`evidence/front-probe-heap.mjs`, 20 rounds, median and worst):

- 432 entries: 0.034 ms p50, 1.012 ms worst, 0.039 us per push-or-pop;
- 3,888 entries: 0.223 ms p50, 0.266 ms worst, 0.029 us per push-or-pop.

Against a tick's p95 of 4.615 ms with the AI's own orders in it (D-003), a whole map's queue work is under 1% of the
tick's median. There is nothing to buy.

**What would change this decision:** a measurement showing the queue's share of a tick above 10% at the density in force,
or a heap operation above 5 us. The probe is committed, so the check is a run rather than an argument, and the change, if
it comes, is its own decision with its own measurement.

Alternatives considered: **(a) quantise now, at 1/16 of a unit, as a precaution** - rejected: it changes the order hexes
are taken in, which changes the front's shape, for a speed nobody has shown is needed; **(b) quantise behind a dial, off by
default** - rejected: an untested branch in the hot path is a branch that is wrong when it is switched on, and the
measurement is the switch.

Consequences: the key is a float and the heap compares floats; `front-heap.test.mjs` pins the order that produces.
