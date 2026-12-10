# O-3 - A5's boundary is prose, and a test of "the army stopped growing" passes with the clamp removed

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A5 asks for two halves at a boundary - the pool stops at one man's worth while every tile is full, and the count
resumes from zero when a tile frees. The plan states both in prose and neither the plan nor the acceptance fixes the
counter's value at either half, so the test the plan promises can be written as "no man is raised while every tile is
full" and pass with the clamp gone: an unbounded counter raises no man while the board is full either. It banks thousands
of tile-seconds instead, and bursts the moment a tile frees - the banked pool the plan's own risks section says this round
must not paper over.

The two texts also disagree about what is banked. A5 says the pool "stops at one man's worth and the fraction stays where
it is"; the plan says "the counter stops at one man's worth (300) and the fraction below it stays where it is". Freezing
at 250 when the board fills and growing to 300 and clamping there are different behaviours with different visible
consequences, and the plan has to pick one.

Evidence:

- `acceptance.md`, A5: "With every owned tile full the pool stops at one man's worth and the fraction stays where it is;
  when a tile frees, the banked man is placed there and the count resumes from zero. A test covers both halves."
- `plan.md:45-46`: "When every owned tile is full the counter stops at one man's worth (300) and the fraction below it
  stays where it is; the moment a tile frees, the banked man is placed there and the count resumes from zero."
- `plan.md:84-85`, the risks: "A cap of one binds before gold does ... this round must not paper over it with a banked
  pool."
- The precedent this is the same class as: T-021's O-7, where `tests/unit/clock-advance.test.mjs` asserted a relationship
  that was `0 === 0` at its own fixture and stayed green with the settlement gutted.

Proposed fix: state the rule as arithmetic and name the assertions.

- While no owned tile has room: `counter = min(counter + increment, MAN)`, with `MAN` the tile-seconds (or the smaller unit
  O-1 settles on) for one man.
- When a tile frees: place one man, then `counter = 0`.
- In `muster-rate.test.mjs`, assert the values, not the outcome: the counter equals `MAN` after any number of ticks with
  every tile full (and not more); one man appears on the tick a tile frees; the counter is 0 after that tick; no second man
  on the tick after it.
- And the mutation that must turn it red: removing the `min(...)` clamp, which leaves "no man is raised while full" true
  and must fail the counter assertion.

## Reviewer closure (round 1)

RESOLVED in the plan text. `plan.md:73-88` states the clamp as `Math.min(counter + increment, MUSTER_UNITS_PER_MAN)` and
the four assertions by value, with deleting the `Math.min` named as the mutation that must turn them red; D-004 settles the
reading the acceptance left open (grow to one man's worth and hold, rather than freeze where the board filled) and rejects
the freeze with a reason. The ambiguity between "the fraction stays where it is" and "stops at one man's worth" is answered
rather than papered over.
