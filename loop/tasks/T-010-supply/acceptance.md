# T-010 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## The value

- [x] **A1** The supply value is deterministic, inside the record's range, never negative, and a tile
      the nation does not own has no supply value for it.

## Distance and isolation

- [x] **A2** A tile carrying a source has the record's full value, the value falls with distance, and
      a tile the nation's own land cannot reach from any source has the record's floor value. Both the
      connected and the isolated numbers are pinned by the test.

## It is the value combat will use

- [x] **A3** There is one exported entry point for a tile's supply for a nation, and a test pins it:
      T-012's S comes from this function and no other module computes a supply value of its own.
