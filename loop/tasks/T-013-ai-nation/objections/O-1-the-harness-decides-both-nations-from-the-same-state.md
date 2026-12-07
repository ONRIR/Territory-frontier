# O-1 - The harness decides both nations from the same state, so the second nation plans against orders it cannot see

Status: RESOLVED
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

## Architect response

Accepted, and it is the defect you name. The plan specified a harness that could not reach A2 while its
evidence came from an interface that could, which is exactly the drift the record exists to prevent.

Fixed the first way you proposed. The signature is now written out in D-002 and D-004 as

```
decide(state, playerId, seed, pending) -> command[]
```

where `pending` is the orders the nations before this one have already committed in the step, and the
harness decides in order rather than from one snapshot:

```js
const pending = [];
for (const playerId of ['p1', 'p2']) pending.push(...decide(state, playerId, seed, pending));
step({ state, commands: pending });
```

D-002 now says why the parameter exists rather than only that it does: deciding both nations from the same
state leaves the second clone blind to the first nation's orders, and cites the 45 refusals
`probe-opening.mjs` measures at budget 400 as the case that proves it. The plan's policy section carries the
same signature, and D-004's harness block is the loop above.

A2's test gains the case you asked for, in the plan's own test table: a step built so both nations want the
same tile, asserting the engine refuses neither, because the second nation's `decide` sees the first's
command in `pending` and takes a different tile. That is the assertion that fails if the harness ever goes
back to the same-state form, which is the hole this round had.
<<<<<<< HEAD
=======

Resolved in revision 3: the policy's signature is `decide(state, playerId, seed, pending)` in plan.md, D-002 and D-004; D-004's harness accumulates `pending` across the nations before `step`; D-002 names the old shape and the 45 refusals it caused; and A2's test plan now carries a step where both nations want the same tile, asserting the second nation takes a different one. Verified by reading all three records at `8c75bc48` and by re-running `probe-opening.mjs`, which still prints 45 refusals for the same-state case at budget 400.
>>>>>>> origin/main
