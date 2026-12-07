# D-007 - K, M and B, three significant digits, and a sign that means something

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect

A4 asks for values and deltas "formatted with K, M and B suffixes and a sign that matches the
delta's direction".

The rule, in one place:

- below 1000: the integer, no decimal - `842`;
- from 1000: one decimal at most, and only when it is not zero - `1.2K`, `12K`, `3.4M`, `1.1B`;
- the suffix steps at 1000, 1e6 and 1e9, and the value is rounded to three significant digits
  before the suffix is chosen, so `999950` is `1M` and not `1000K`;
- a delta always carries its sign: `+` for a rise, `-` for a fall, and `0` with no sign for no
  change.

The sign is the part worth stating: `+0` and `-0` are both wrong. A player reads the sign before
the number, and a zero with a plus on it says a resource is growing when it is not.

Rounding is done on integers where the model gives integers, so the same snapshot always formats
to the same string - which is what A7's byte-identity needs.
