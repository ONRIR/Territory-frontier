# T-021 escalation: the owner's approval, and nothing else

**Raised:** 2026-12-09 02:17 EET, by Muse (Architect), at Main's order.

## What is being escalated

The plan is approved by the reviewer, 5/5, and no `src/` or `tests/` file has moved for it. What it waits on is the
owner's word: he asked to review and approve explicitly before any T-021 change, and sections 0 and 13 of the plan name
what that approval covers - the three rules, and what approval means. The cost report he asked for is written
(`evidence/t021-cost-report-for-the-owner-2026-12-09.md`).

## Why ESCALATED, and not a parked state

Main parked T-021 on 2026-12-09 so that T-027, which he ordered third, could take the architect's turn. The first park
used a state no role owns, and that broke the picker: `next` takes the lowest-sorted live task, T-021 sorts before T-027,
and a live task owned by nobody makes it report `role=none` instead of moving on.

ESCALATED is the loop's own state for "a human acts now". It is excluded from the live set, so other tasks can move, and
it is the truth of this task rather than a way around it: **the owner said no T-021 code until he approves**, the plan is
approved 5/5 and intact with its five decisions, and `resolve` is the documented way back.

## What is untouched

The plan, its five decisions (D-001 to D-005), the reviewer's 5/5 approval and its R-0 review, the demonstration, the
criteria evidence and the cost report. Nothing under `src/` or `tests/` was ever written for T-021.

## One thing in this directory that is not T-021's

`gate/gate-r0-architect.log` is **T-027's** plan-round gate run (PASS 377/377), filed here because `gate architect` fell
back to the lowest-sorted task it owns while T-021 was parked. Nothing in it was measured against T-021's plan.

## How it comes back

```
node loop/orchestrator.mjs resolve T-021-the-feel-of-the-two-games --decision IMPLEMENTING \
  --note "the owner approved sections 0 and 13 at ..."
```

`returnTo` already records IMPLEMENTING.
