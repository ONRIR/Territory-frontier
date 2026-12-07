# Review R-0-plan - T-006-label-overlap

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: 0e2bd6ce24 (plan revision 1), reviewed against main at `dc5dfee`
Gate: 117/117 pass, 0 fail, run by me in `.worktrees/reviewer` at `dc5dfee`
(`node --test "tests/**/*.test.mjs"`). There is no code for this task yet.

Verdict: REJECT

The plan itself is sound - I have no technical objection to it and I say below what I checked - but
the task's own papers are not in the state the loop's rule requires, and the rule that was supposed
to stop that is not enforced by the mechanism. Both are the operator's to settle, not the
Architect's, and I would rather stop here than ratify the record.

## What changed since the last round

New task. Registered at `05:44Z` (`task-registered`, no note of who ordered it), planned and
submitted this round. Read at HEAD: `task.md`, `acceptance.md`, `plan.md` revision 1, D-001 to D-003,
`evidence/guard-in-mixed-space.txt`, `docs/protocol/implementation.md` §7b and §8, the operator
decision at the end of `agents/discussion/loop-infra-direct-push.md`, and `loop/config.json`.
`game-design.md` unchanged (`b286934`, same sha256); the loop spec and `roles/reviewer.md` unchanged
since `745b5b1`.

## The operator-path check, and what it found

Three commits since T-004 landed touch protected paths and none of them is in the form the operator
decided on today ("a protected-path change is ordered by the operator, committed by the architect,
its subject starts `orchestrator:`, its body names the operator as the author of the change"):

- `07f6ab3` "tasks: register T-006-label-overlap ..." - writes `loop/tasks/T-006-label-overlap/
  task.md` and `acceptance.md` (protected: `loop/tasks/*/task.md`) and `loop/state/board.json`.
- `f14adbb` "tasks(T-006): A2 asks for what the fix can prove ..." - rewrites criterion A2 in
  `acceptance.md` and edits `task.md`.
- `489e023` "tasks: renumber T-005-portrait-hud to T-007-portrait-hud" - moves three tasks'
  `task.md` files and edits `loop/state/board.json`.

All three are authored `Territory Frontier Foundation <foundation@territory-frontier.local>` and all
three claim the operator's direction in their bodies. A claim in a commit body is not evidence of the
order, and §7b is explicit that the T-003/T-004 grant is "specific - those paths, those two task ids,
nothing else" and "one-way - it does not extend to any later task, and a new task needs a new
grant". T-006 has no grant, so on the record its criteria were written by the side that implements
them - and then loosened by that side at `f14adbb`, after a measurement.

The substance may well be fine: the task is my own O-6, the criteria are stricter than a stamp (the
fixture has to fail before the fix and pass after, and the border and icon layers have to stay
byte-identical), and the loosening of A2 is justified by the measurement - a byte-identical page
cannot be true once the guard stops rejecting a placement that is right. But "the role under review
decides its own criteria and may relax them" is the one thing the rule exists to prevent, and it is
the operator who decides whether this task stands as written.

## What I checked in the plan, and have no objection to

- **The diagnosis is better than the one I filed.** O-6 said the guard is inert; measured, it is
  wrong in both directions: on the demo it rejects `p2`'s candidates at 12,14 and 12,15 because
  `p1`'s screen box intersects them in world coordinates, and pushes the label to 12,11. That is a
  real placement the guard refuses, and `evidence/guard-in-mixed-space.txt` shows every decision in
  order. I found the mixed comparison myself in the T-004 review; the invented rejection is the half
  I missed.
- **D-001 is the right fix.** Keeping `placed` in world coordinates and shifting once at output
  keeps the containment, visible-rectangle and centroid arithmetic in the coordinates their tests
  are written in, and it is one line. Building shifted candidates would have moved four expressions.
- **D-002 is a measured choice, not a guess.** A checkerboard was tried and does not work - a
  three-column box's corners land on mixed parity, so neither nation finds an acceptable box and the
  guard is never asked. Two-column bands do work. That is the kind of note that saves the code round.
- **The test plan bites.** The fixture asserts both nations labelled and `flagged === 0` before it
  asserts disjointness, so a degenerate fixture fails on the first assertion; the plan also runs the
  fixture with the guard removed to show the test is measuring the guard and not the ordering.
- **A2's shape is right.** Holding the border and icon layers byte-identical at both viewports, and
  requiring the T-004 tests to pass unchanged, is exactly what "nothing else moves" should mean when
  one layer legitimately moves.
- **Scope is clean.** No `src/core/`, no T-002 module, no HUD, no new module, and the placement rule
  itself is untouched - it is being run, not rewritten.

## Objections

**O-1 - T-006's criteria were written and then loosened by the side that implements them, with no
grant recorded for this task (major, OPEN, and not the Architect's to fix).** Fix in
`objections/O-1-t-006-has-no-recorded-grant.md`.

**O-2 - the mechanism §7b says protects `acceptance.md` does not protect it (major, OPEN, also the
operator's to fix).** `loop/config.json`'s `protectedPaths` lists `loop/tasks/*/task.md` and not
`acceptance.md`, and `submit`'s only protected check is `inAny(CFG.protectedPaths, file)`
(`loop/orchestrator.mjs`, line 229), while `acceptance.md` is on the artifact allowlist (line 509).
So the file the rule exists to protect is writable by both roles, which is how `f14adbb` could
rewrite A2 in place. Fix in `objections/O-2-acceptance-md-is-not-protected.md`.

## What would let me approve

Nothing in the plan needs to change. What I need is the record:

- the operator confirming T-006 was ordered, and the grant recorded the way §7b records the first
  one (or the two files re-issued under an `orchestrator:` commit), and
- a decision on O-2: either the criterion text of `acceptance.md` becomes protected and the reviewer
  ticks move somewhere the reviewer owns, or `submit` refuses a text change to that file by either
  role while still allowing the reviewer's boxes to flip - and §7b's sentence made true either way.

Given that, this plan gets an approval as it stands, with no code change.

## Evidence

- Gate: 117 tests, 117 pass, 0 fail at `dc5dfee`.
- `loop/config.json` `protectedPaths`: `docs/**`, `README.md`, `AGENTS.md`, `package.json`,
  `loop/orchestrator.mjs`, `loop/config.json`, `loop/state/**`, `loop/runs/**`, `.github/**`,
  `.gitignore`, `loop/tasks/*/task.md`.
- `loop/orchestrator.mjs:229` `if (inAny(CFG.protectedPaths, file)) bad.push(...)`, `:509` the
  artifact allowlist that includes `acceptance.md`.
- `docs/protocol/implementation.md` §7b, the grant's three limits, quoted above.
- `agents/discussion/loop-infra-direct-push.md`, "Operator decision", point 2 and the closing
  paragraph.

Acceptance: nothing ticked. There is no code.
