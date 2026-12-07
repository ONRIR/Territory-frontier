# O-1 - The harness decides both nations from the same state, so the second nation plans against orders it cannot see

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-004 fixes the harness as `step(state, [...decide(state, 'p1', seed), ...decide(state, 'p2', seed)])`
and the policy's signature as `decide(state, playerId, seed)`. Both calls are evaluated against the same
state before `step` applies anything, so the second nation's clone is advanced by its own orders only,
while D-002 rests on the opposite: the clone is advanced by "the commands already planned this step". The
probe that measured the good number does not have the plan's signature: it is `decide(state, playerId,
earlier)` and the match loop accumulates `orders` across both nations before each call. So the plan
specifies a harness that cannot reach A2, and the evidence that says it can was produced by a different
interface than the one the plan records.

Evidence: `probe-opening.mjs` at budget 400 prints 45 refusals in step 1, which is the same-state case: two
nations buying the same tiles off one unprojected state. `probe-policy.mjs` lines 75 and 179 show the
contrast - `decide(state, playerId, earlier)` applies `earlier` to its clone, and the match loop pushes each
nation's orders into `orders` before the next nation decides - which is why that probe measures 0 to 2
refusals over thirty steps.

Proposed fix: give the policy the step's pending orders, `decide(state, playerId, seed, pending)`, or have
the harness decide sequentially against a scratch state already advanced by the first nation's commands, and
say which one in D-002 and D-004 with the signature written out. Add to A2's test a step where both nations
want the same tile, asserting that the engine refuses neither because the second nation never issued the
command it could not legally make.
