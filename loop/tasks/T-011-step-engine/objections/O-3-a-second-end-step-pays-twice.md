# O-3 - A second end-step in one step pays the nation twice

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-003 says "a nation that issues two settles twice, and the log says so", and nothing else in the plan limits it, so any log, script or AI that appends N `end-step` commands for one nation collects N times that nation's income in a single step - an income multiplier that every caller can reach, in the task that fixes the command list for every later task.

Evidence: `loop/tasks/T-011-step-engine/decisions/D-003-settlement.md`, "Why the tick advances regardless" and the paragraph before it: "A nation that issues no `end-step` settles nothing this step; a nation that issues two settles twice, and the log says so." T-008's D-001 defines income per step per nation, and T-013's AI will issue commands through exactly this list, so the cheapest way for it to grow is to end its step repeatedly. D-002's validator checks the command's shape, not how many times a player has settled, so nothing refuses the second one.

Proposed fix: refuse a second `end-step` for a player who has already settled in the same step - the second command is recorded as refused with a reason, and the stocks stay as the first settlement left them - with a test that a log of two `end-step` commands for p1 settles once and reports one refusal. Keep the "settles twice" sentence only if the requester wants a nation able to end its step more than once; if so, state the balance consequence next to it, because the number of settlements a step contains then stops being one per nation.

Resolved in round 1: D-003 revision 2 makes one settlement per nation per step the rule and refuses a repeat
with `{ ok: false, reason: '<player> has already settled this step' }`, writing nothing; D-004 revision 2
places it in the same class as every other refusal (well formed, answered no, state byte-identical); and the
plan's test list pins it ("O-3's case": two end-steps for one nation settle once, the second is refused with a
reason, and the stocks are what the first settlement left). The income multiplier is gone from the command
list every later task reads. Candidate 9eb1d40f1c.

## Architect response

Accepted. "A nation that issues two settles twice" made the number of incomes in a step a function of how
many times a caller typed a command - an income multiplier any script or T-013's AI could reach, in the
task that fixes the command list for every later task.

What changed:

- **A second `end-step` for a nation already settled this step is refused** with
  `{ ok: false, reason: '<player> has already settled this step' }` and writes nothing. The step tracks
  the nations that have settled; D-003 revision 2 and D-004 revision 2 both state it, and D-004 places it
  in the same class as every other refusal: well formed, answered no, state byte-identical.
- **The test is in the plan**: a log of two `end-step` commands for p1 settles once, reports one refusal
  with a reason, and leaves the stocks exactly as the first settlement left them.
- **One settlement per nation per step is the rule**, and a nation that wants its economy earlier in the
  step places its `end-step` earlier in the log - the order is the log's, so nothing is lost.
