# D-007 - An owned tile is never taken, and two test boundaries

Status: DECIDED
Decided by: the owner, relayed by the human operator at implementation time; written up by the architect

## 1. Expansion never takes a tile somebody already owns

The approved plan's `canExpand` had five refusals: off the map, water, already yours, not
adjacent (or not your start tile when you own nothing), and cannot pay. It did not say what
happens when the target is owned by *another* player, and `expand` silently transferred it.

The owner decided the case: a first move may not take a start tile another player already owns,
and by extension expansion does not take owned tiles at all. Ownership changes hands through
`transfer`, which is an explicit, separate call with its own refusals - not as a side effect of
paying for a tile.

So `canExpand` has a sixth refusal, checked after "already yours" and before the adjacency
check:

    tile <k> is already owned by <player>; expansion takes unowned tiles

and `setStart` refuses a tile that any player already owns:

    tile <k> is already owned by <player>

`expand` now claims and never transfers. If a claim were ever refused after the money moved,
the money is credited back, so "a refused expansion changes nothing" survives even the
unreachable path.

New named test, in `tests/unit/expansion.test.mjs`: **"a first move may not take a start tile
another player already owns"** - sets p2's start, has p1 take and then own that tile, then
asserts p2's first move is refused, that the serialized state is byte-identical before and
after, that p2 was not charged, and that p1 still owns the tile. `tests/unit/ownership.test.mjs`
also asserts that `setStart` refuses an owned tile and records no start.

## 2. A balance exactly equal to the cost is enough

The boundary is `balance >= cost`, not `> cost`. "The first tile costs a positive integer" and
"expanding deducts exactly the quoted cost" now include a ledger holding exactly the quoted
cost, asserting the expansion succeeds and the balance ends at 0; "an unaffordable expansion
changes nothing" now includes a ledger holding `cost - 1`, asserting refusal with no state
change. Both ends of the boundary are covered, not just "plenty" and "none".

## 3. The offset round-trip covers both parities

`toOffset` has a row-parity term, so one map height exercises one parity. The named test
"offset round-trip on a 7 by 5 map" now loops over a 7 by 5, a 7 by 4 and an 8 by 4 map, each
with `width !== height` asserted, so both parities and both odd and even widths are covered
under the same test name the acceptance mapping points at.

## 4. The gate command is a glob, not a directory

Machinery, not game code, but it decides whether anything can be gated at all. `node --test
tests/` does not work on Node 22.23.5: with `tests/` present it resolves the argument as a file
and dies with `MODULE_NOT_FOUND`; with it absent it says `Could not find 'tests/'` - which is
what the Reviewer reported in R-0-plan and R-2-plan. The gate is now `node --test
"tests/**/*.test.mjs"`, Node expands the glob itself, and `loop/config.json` is the single
source of the command: the role instructions print it from the config. Fixed on `main` as
`1ce582b`, before the first gate run.
