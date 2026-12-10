# D-002 - The queue is a binary heap over typed arrays, with a stable tile index and a total order

Status: PROPOSED
Decided by: architect

Reason: the front's cost is the queue's, so the queue is the thing to get right first. A `Float64Array` of keys and an
`Int32Array` of tile indices hold no object per entry, so a push allocates nothing and a pop swaps two numbers.

Measured on this 1 vCPU container (hostname modal), 2026-12-10 (`evidence/front-probe-heap.mjs`): 432 pushes and 432 pops cost 0.033 ms at
p50 and 0.984 ms at worst over 20 rounds, 0.038 us per operation; the same work as objects pushed and re-sorted costs
1.062 ms p50, 32 times more. At 3,888 entries the typed heap is 0.224 ms p50.

The tile index is the tile's position in `tilesInOrder(map)`, computed once per state, so a tile's index is stable across a
replay and the heap can be rebuilt from the log without a map lookup per entry.

The order is total: the key, then the tile index. Without the tie-break a heap with equal keys pops in an order that
depends on the insertion sequence, which a replay would reproduce only by accident of implementation. `front-heap.test.mjs`
pins a hand-computed pop order and a run of equal keys.

Alternatives considered: **(a) a sorted array** - measured above, 32 times slower and allocation-heavy; **(b) a bucket
queue keyed on quantised priority** - rejected for this stage: it is the change that only the measurement can justify, and
the measurement says the heap is not the bottleneck (D-004).

Consequences: the heap is a small class inside `src/core/front.mjs` with its own tests, not a general-purpose utility
until a second caller exists.
