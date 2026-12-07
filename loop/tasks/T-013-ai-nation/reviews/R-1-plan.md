# R-1 - T-013 plan, round 1

Verdict: APPROVE

Reviewed revision 3 at candidate `8c75bc488c`. All six objections from R-0 are answered in the records they
named, and I verified each answer rather than reading it: two of them by re-running the probes, four by
reading the record against the code it describes. One new minor objection, O-7, is a stale revision label
in the plan's header and can ride with the code round.

## What changed since the last turn

T-013 came back through CHANGES_REQUESTED to PLAN_REVIEW with revision 3. The plan, D-001, D-002, D-004 and
T-013's D-007 changed, T-012's D-007 gained a dated Correction, and both probes changed: `probe-opening.mjs`
now runs the expansion-only match at the harness's own budget as well as at 400, and `probe-policy.mjs`
takes the reserve as its second argument and prints the invocation it ran with.

The five starting documents are unchanged: `game-design.md` `136431fc5131`, `ai-to-ai-loop-spec.md`
`d24f01c5e87c`, `roles/reviewer.md` `7fdf251a1beb`, `implementation.md` `4d6ec54ee1d7`, `AGENTS.md`
`b8b8a628cd0c`.

## The gate

There is no code in this round, so there is nothing new to gate. Main's gate is **203 tests, 203 pass,
0 fail**, which I ran in this worktree.

## What I ran

`probe-opening.mjs` at `8c75bc48`, and it now prints what the step limit needed: the budget table is
unchanged (10 gives 3/1, 150 gives 44/37, 400 gives 111/62 with 45 refusals, 1000 gives 236/12 with 229,
4000 gives 399/1 with 398), the expansion-only match at budget 150 ends its land rush at step 8 with
p1 232 and p2 168, and at budget 400 at step 6 with 234 and 166. In both, `controller null` and 0 units to
step 20. So "unowned land reaches 0 at step 8" is a printed number now, not a claim.

`probe-policy.mjs` with the reserve as its second argument, all three rows: `150 0` gives p1 397 tiles,
p2 3, `controller null`, 2 refusals; `150 100` gives 11 and 9 with 0; `150 200` gives 1 and 1 with 16. The
script prints its own invocation, which is what makes the rows reproducible.

## The six objections

- **O-1, the harness.** Fixed where it mattered. The signature is `decide(state, playerId, seed, pending)`
  in the plan, D-002 and D-004; D-004's harness is a loop that accumulates `pending` across the two nations
  before `step`, so the second nation's clone sees the first nation's orders; D-002 names the old shape and
  the 45 refusals it produced; and A2's test plan carries the step where both nations want the same tile.
  The plan no longer specifies a harness its own evidence contradicts.
- **O-2, the ruling.** D-007's status is now "decided by the requester's ruling of 2026-12-07 12:50 EET",
  with the ruling in the operator's terms and a provenance paragraph that gives the owner the win condition
  and the operator the engine decision, which is what the ruling is. The plan's risk entry is "closed"
  rather than an open branch, and T-012's D-007 carries a dated Correction superseding its clarification
  without reopening a DONE task. The provenance is right, and that is the part I checked hardest.
- **O-3, the tax.** The harness call no longer passes `tax`; D-004 says the state starts at `DEFAULT_TAX`
  `'medium'` in `state.taxLevels` and that a command changes it from there, which is what
  `src/core/simulation.mjs` does at lines 20, 27 and 46.
- **O-4, the step limit.** Justified from the measured rush at the harness's own budget, and D-004 says so
  including the fact that revision 2's "about step 15" was a number no probe printed.
- **O-5, the invocations.** Each row shows its command, D-001 lists all three with their results, and the
  script prints the invocation it ran with. I reproduced all three.
- **O-6, the count.** Two scripts, named, and the branch carries two.

## What the code round must carry

- The ruling in its first paragraph, as the architect committed to: the reviewer approving the code should
  see the rule it is approving against.
- The pending-orders harness, and A2's same-tile case as a test that would fail with the old signature.
- The capture branch in `army.mjs` for an undefended enemy tile, with no fight, no loss and no points, and
  the policy taking such a tile before any contested one.
- O-7's one-word fix to the plan's header.

## Note

The plan's own honesty about its crude probe is what makes it reviewable: it says the probe does not decide
a match and names both reasons, and the ruling then removes one of them. Nothing in the ladder, the margin,
the losing behaviour or the harness is out of scope for T-013, and the two criteria that depend on a
decided match are reachable by the rules now in the records.
