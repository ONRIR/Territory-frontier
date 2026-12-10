# D-011 - the step's cost at his density is per order, so the step has its own target and his phone measures it

Status: PROPOSED
Decided by: architect

Reason: his first condition of 2026-12-10 is that the simulation step itself comes down, not only the AI, and that the
target is measured on his phone rather than on the loop's box. The measurement says where the cost is. At 3,888 cells,
two nations, on this box (Node v22.23.5, 1 vCPU, 2026-12-10), a step carrying no commands costs **0.03 ms**, a step
carrying the two nations' `end-step` costs **3.22 ms**, and a step carrying the AI's own **792 orders** for the cycle costs
**124.85 ms** on a state the previous cycles had grown to 1,017 and 1,723 owned tiles. The cycle before it, 742 orders,
cost 105.1 ms. So the tick's fixed cost is 3.2 ms and the rest is **about 150 µs a command**, against 64.4 µs a command
measured at 432 cells.

A profile of that run (`node --cpu-prof`, 10,442 samples) puts **49.2% of the samples in `expansionCost`**, 7.6% in
`parseKey`, 7.5% in `ownedTiles`, 5.8% in `nationYield`, 4.8% in `tileAt` and 6.7% in garbage collection. `expansionCost` is
a function of the nation's border and the tick, and it is being recomputed for every claim.

So: **the target is three numbers, and the phone is what checks them.** At 3,888 cells on his Realme 10, the fixed step at
most **5 ms**, a command at most **50 µs** (a third of today's), and a cycle of 800 orders at most **45 ms**. Stage 5 runs
the same harness on the phone and reports the three with the machine named; the loop's box is the reference, not the
verdict. The 122.5 ms he was shown is this same quantity - a step carrying a grown nation's order set - and not a property
of the map's size.

How it comes down, taken from the profile and not from taste: one `expansionCost` per nation per tick, read by the cycle's
claims, and the owned-tile list and the tile lookup read once a tick through the index instead of rebuilt per claim. That
touches `src/core/expansion.mjs` and `src/core/ownership.mjs` and leaves `hex.mjs` and `map.mjs` untouched. The test holds
the shape rather than a millisecond, so it survives a slower box: 800 claims in one step cost at most one expansion scan
plus 800 indexed writes, and the cached value equals the uncached one for every claim of a cycle.

Alternatives considered: **(a) a millisecond budget in the test** - rejected: it passes or fails with the box, and the
owner's phone is not the box. **(b) cut the AI's order count instead** - rejected as the answer to this condition: the
owner named the step, and the order count is the AI's own behaviour (D-009's cadence and the AI's rules), so reducing it
would be a balance change he has not judged. **(c) move the step to a worker as well** - rejected for now: the step mutates
the state the drawing reads, so it would need a second copy of the world and a merge rule, which is a larger change than
the measurement asks for; if the phone misses the target after the fix, this is the option to put to him, with the three
numbers.

Consequences: the tick at 3,888 can only hold the orders and the drawing inside 100 ms if the drawing is incremental, which
is why the redraw rules and the one-path-per-nation fallback stay in Q7 and stage 6 measures them. If stage 5 or 6 misses,
the plan stops there with the three measured numbers and the two ways to hold a tick at this density - a longer tick, or
fewer drawn cells - and the owner picks; neither is decided here.
