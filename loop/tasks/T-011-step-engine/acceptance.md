# T-011 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

## One step

- [x] **A1** A step advances the tick by exactly one, and the same state with the same command list
      produces byte-identical state twice.

## Refusals

- [x] **A2** A command that is refused changes nothing, reports a reason, and does not stop the
      commands after it: a log of one legal command between two refused ones applies exactly the legal
      one, and the state differs from the start only by that command and the tick.

## Replay

- [x] **A3** A log of N steps, replayed from the seed, reproduces the same bytes as the first run, and
      the log round-trips through its own serialisation unchanged.

## The byte form carries the state

- [x] **A4** The canonical byte form carries the tick, the buildings, the resource stocks and the
      units: two states that differ in only one of those differ in the bytes, and two identical states
      are byte-identical.
