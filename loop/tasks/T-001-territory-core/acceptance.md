# T-001 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only
after verifying it. Every box needs at least one test that would fail without the work.

## Grid

- [x] **A1** `neighbors(q, r)` returns six distinct tiles, each at distance 1, and the
      neighbour relation is symmetric (if b is a neighbour of a, a is a neighbour of b).
- [x] **A2** `distance(a, b)` is 0 for the same tile, 1 for neighbours, symmetric, and obeys
      the triangle inequality over a random sample of tiles.
- [x] **A3** offset conversion round-trips: `toOffset(toAxial(offset))` equals the offset it
      started from, for every tile on a non-square map.

## Generation

- [x] **A4** The same seed produces an identical map; two different seeds produce different
      maps. The check compares the full tile data, not a summary.
- [x] **A5** Every tile has a terrain from the six design types, and the map contains more
      than one terrain type for any map larger than a few tiles.
- [x] **A6** Every tile has integer population and resource values within the documented
      bounds, and the totals are reported.

## Ownership

- [x] **A7** A player's tile count always equals the number of tiles whose owner is that
      player, checked as an invariant after a long random sequence of transfers.
- [x] **A8** Transferring a tile owned by nobody, or owned by the player itself, is a no-op
      that does not corrupt counts; transferring from a player who does not own the tile is
      refused.

## Expansion

- [x] **A9** A player may expand only into a tile adjacent to one it already owns, or into a
      designated start tile; a non-adjacent tile is refused with a reason.
- [x] **A10** Expansion cost is a positive integer that grows with distance and with the
      target tile's terrain difficulty, and never decreases when the target is more valuable.
- [x] **A11** Expanding deducts exactly the quoted cost from the player's balance, and an
      expansion the balance cannot cover is refused without changing any state.

## Determinism

- [x] **A12** Running the same seed and the same command sequence twice produces byte-identical
      state, and a different command sequence produces a different state.
