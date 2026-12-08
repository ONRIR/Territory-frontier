# The loop

`orchestrator.mjs` is the whole runtime. It is deterministic code: it holds no model, calls no
model, and makes no judgement about the work. It decides whose turn it is, hands out the
brief, checks what the agent did, runs the tests and moves the state machine.

```
node loop/orchestrator.mjs <command>
```

| Command | What it does |
|---|---|
| `init` | Creates `.worktrees/architect` and `.worktrees/reviewer` on their branches. Idempotent. |
| `status` | The board, the lock, the open objections, acceptance progress per task. |
| `next` | Prints `role=... task=... state=...` for whatever schedules the agents. |
| `turn <role>` | Refuses if it is not that role's turn or another role holds the lock; syncs the worktree; prints the brief. |
| `submit <role> --message "..."` | The only way a turn ends. Scope check, deletion check, artifact checks, the gate, the merge, the state change, the transcript line. |
| `release <role>` | Hands the turn back without submitting. |
| `gate` | Runs the test gate on `main` by hand. |
| `verify [task]` | Re-checks a task's completion conditions. |
| `resolve <task> --decision <state> --note "..."` | A human settles an `ESCALATED` task. |

## Scheduling

The orchestrator cannot wake anything. Something outside it does, and all it needs is:

```bash
role=$(node loop/orchestrator.mjs next | sed -n 's/^role=\([a-z]*\).*/\1/p')
[ -n "$role" ] && wake_agent "$role"     # whatever starts an agent session
```

A cron entry or a systemd timer calling that every few minutes is enough. One turn at a time
is guaranteed by the lock, not by the scheduler.

### The board is read from origin, not from your checkout

`status` and `next` fetch and fast-forward the integration branch before they print, and `status` prints which board it
read. A worktree's copy of `loop/state/board.json` is a cache: every landing makes every other checkout stale by
construction, so a worktree that predates a landing reports the previous state. On 2026-12-08 the architect read `status`
at 08:45 in a worktree that predated T-018's landing and saw the task in REVIEW when origin/main had said DONE since 08:09,
and held a turn on a state that had already finished. Anywhere else you read the board, read
`git show origin/main:loop/state/board.json`.

## What the orchestrator refuses, and why it matters

| Refusal | Rule it enforces |
|---|---|
| A turn for the role that is not on turn | Only one agent works at a time. |
| A turn while the other role holds the lock | No two agents editing the same files at once. |
| A file outside the role's write scope | The Reviewer cannot edit the implementation; the Architect cannot edit the review. |
| A deletion of a tracked file without a recorded approval | Nothing destructive without the user's approval. |
| An empty commit, or uncommitted changes at submit | The other side reads commits, not working directories. |
| Code submitted without a test change | No implementation without tests. |
| A failing gate at submit | The tests are the only gate to done. |
| An objection with no `Reason:` or `Proposed fix:` | Every objection carries a technical reason and a fix. |
| A review with no evidence, or under 150 characters | No approval for the sake of politeness. |
| `APPROVE` with an open objection, a failing gate, or an unchecked acceptance criterion | The completion conditions are checked, not asserted. |
| `REJECT` with no blocking objection | You cannot block work on a preference. |
| A rejection past `maxRounds` | No infinite loop; it escalates to the human instead. |

## Files

```
config.json           roles, write scopes, protected paths, gate command, round cap
state/board.json      the state machine - committed, so the state lives in the repo, not in a process
state/locks.json      the write lock - not committed, it is runtime
state/approvals.json  the human's recorded approvals for destructive changes
tasks/<id>/           task.md, acceptance.md, plan.md, decisions/, objections/, reviews/, gate/, escalation.md
runs/<run>/           transcript.md
```
