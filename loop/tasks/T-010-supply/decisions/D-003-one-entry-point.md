# D-003 - One entry point, and a test that keeps it the only one

**Decision.** `src/core/supply.mjs` exports exactly one function:

```
supplyAt({ map, ownership, buildings, playerId, tile }) -> { ok: true, supply } | { ok: false, reason }
```

A tile the nation does not own is refused with a reason rather than given a number: supply is a fact about
a nation's hold on a tile, and a tile it does not hold has none. The module exports no second function, no
helper and no field builder; everything else is internal.

**Why exactly one.** A3 is about T-012's S coming from here and nowhere else. Two entry points - say a
cheap one for a single tile and a bulk one for a territory - would be two places to change when the model
moves, and T-012 would eventually use whichever it found first. One function is slower for a caller that
wants a whole territory, and the record accepts that: a 24x18 map is 432 tiles, a nation owns at most a few
hundred, and a breadth-first walk per query is a few hundred operations in a step that already does more
work than that.

**How the test keeps it true.** The A3 test does three things: it asserts the module's export list is
exactly `['supplyAt']`; it pins the function's answers on a fixture; and it reads every file under `src/`
and fails if any file other than `supply.mjs` contains a supply computation - a `supply` identifier, or a
distance-to-a-source walk. A second implementation added later, in T-012 or anywhere else, fails that
test rather than being caught in a review.
