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

## Revision 2 - the scan fails a definition, not the word (O-2)

**What was wrong.** Revision 1's scan failed any file under `src/` containing a supply identifier. That
fails T-012 the moment it imports `supplyAt` and holds the result, and T-014 when it renders the
number - both legitimate callers, neither a second computation. The criterion is a second *computation*,
and the scan has to name that and nothing broader.

**What it does now.** The test fails a file that **defines** a supply function or a supply value, in two
clauses:

```
/(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+\w*[Ss]upply\w*/
/(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+\w*[Ss]upply\w*\s*=(?![^\n]*\bsupplyAt\s*\()/
```

The second clause's negative lookahead is the point: a declaration whose initialiser calls `supplyAt` is
a **caller**, not a computation, so T-012's `const supply = supplyAt({ ... })` passes. A declaration
initialised from anything else - `const supply = 100`, `const supplyOf = (tile) => 100` - fails. A file
that imports `supplyAt` and holds its result passes, because an import is not a definition. A
file that declares `function supplyAt`, `const supplyOf`, `function computeSupply` or `const supply =`
fails. The detector is asserted against five source strings in the test - two that must pass and three
that must fail - so the rule itself is pinned rather than implied by however the tree happens to look
today. Then the tree is scanned: every `.mjs` under `src/` except `supply.mjs`, with the offender list
asserted empty so a failure names the file.

**What it does not catch, and why that is the right line.** A file could compute a supply-like number
without the word supply - a local `distanceToNearestWarehouse` inside T-012. No scan over source text
can rule that out; the protection is that the value has exactly one definition and T-012's formula is
reviewed against A3. The scan catches the realistic failure, which is a second implementation under a
name that says what it is.
