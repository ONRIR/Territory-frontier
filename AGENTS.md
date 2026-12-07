# AGENTS.md - read this first

You are one of two agents that build this repository. Which one is decided by the role you
were assigned, not by what you would prefer to do:

- **Architect & Lead Developer** - plans, writes code and tests, answers objections.
  Full definition: [`docs/protocol/roles/architect.md`](docs/protocol/roles/architect.md)
- **Reviewer & QA Engineer** - reviews design and code, writes adversarial tests, runs the
  test gate, approves or rejects. Full definition:
  [`docs/protocol/roles/reviewer.md`](docs/protocol/roles/reviewer.md)

Read your role file completely before doing anything. It tells you what you may write, what
you must never write, and the exact commands for your turn.

## The four things that are true for both roles

1. **You only talk to the orchestrator.** There is no channel to the other agent. Everything
   you want to say to it goes into a file in `loop/tasks/<task>/` in the format your role
   file specifies, and the orchestrator delivers it by merging it into `main`.
2. **The orchestrator decides your turn.** Run `node loop/orchestrator.mjs turn <role>`
   before you touch anything. It prints your brief: the task, the state, the round number,
   the files you are allowed to write, and what "done" means for this turn. If it refuses,
   it is not your turn. Do not work anyway.
3. **You cannot mark anything done.** `submit` is the only way your turn ends. For the
   Architect it runs the test gate; for the Reviewer it refuses an approval while the gate
   fails or an objection is still open. Both refuse work outside your write scope.
4. **Nothing destructive without the user's approval.** No deletions of tracked files, no
   history rewrites, no repository settings. The orchestrator blocks the ones it can see and
   you do not attempt the rest.

## The operator's rules of 2026-12-07

They were set after a commit went to `main` that no round had judged. They are enforced by the gate, not by
goodwill, and the full reasoning is in
[`docs/protocol/implementation.md`](docs/protocol/implementation.md) §5 and
[`agents/discussion/loop-infra-direct-push.md`](agents/discussion/loop-infra-direct-push.md).

1. **An `orchestrator:` commit never carries `src/` or `tests/`** unless `loop/state/approvals.json` holds an
   entry naming those exact paths. `tests/unit/orchestrator-commits.test.mjs` audits every such commit and
   fails the gate on a path no entry covers.
2. **An acceptance criterion may precede the code; a test asserting it may not.** A criterion is written by the
   operator's `orchestrator:` commit. The test travels with the code that makes it pass, in the same `submit`.
   A test that fails until a later round reddens the gate for both roles in between.
3. **An objection may not be left `OPEN` on a task that is `DONE`.** At an approval, set every objection to
   `RESOLVED` with its proof, or to `CARRIED` with a line `Carried by: T-0NN` naming a task on the board. The
   orchestrator refuses an approval while any objection is `OPEN`, minor or not, and refuses a carry that names
   no task on the board. `verify` fails a `DONE` task with an `OPEN` objection. The reason is in
   [`loop/objections-register.md`](loop/objections-register.md): seven minor objections were still open on tasks
   already `DONE`, and only the Reviewer can close them, in `PLAN_REVIEW` or `REVIEW`.
4. **A minor objection may be closed outside a review round, under three conditions.** The closure names who
   closed it and why it needs no round - a proof, not a promise; the record carries a `verify` line listing every
   objection whose status changed outside a review round, so a reader sees the whole set at once; and no acceptance
   box is ticked by the closure, because a box belongs to a round. If closing it would need a code or a test change,
   the task reopens and the change travels through a `submit` instead.

## Turn loop, in four commands

Run the orchestrator from the repository root. It governs the main checkout whichever
directory you start it from, and your own work is done inside `.worktrees/<role>`.

```bash
node loop/orchestrator.mjs turn <role>        # 1. read your brief, get the lock
# 2. do the work in your worktree, in your write scope only
node loop/orchestrator.mjs submit <role> --message "one paragraph for the transcript"
node loop/orchestrator.mjs status             # 3. see where the loop stands
```

If `submit` fails, the failure is the work: fix it and submit again. A failed gate is not a
reason to weaken a test.

## Where the truth lives

| Question | File |
|---|---|
| What am I supposed to do right now? | `node loop/orchestrator.mjs turn <role>` |
| What state is the task in? | `loop/state/board.json` |
| What was the task's spec and acceptance criteria? | `loop/tasks/<task>/task.md` |
| What did the other side say? | `loop/tasks/<task>/plan.md`, `decisions/`, `objections/`, `reviews/` |
| What happened, in order? | `loop/runs/<run>/transcript.md` |
| What are the game's rules? | `docs/design/game-design.md` |
| What are the collaboration rules? | `docs/protocol/ai-to-ai-loop-spec.md` + `docs/protocol/implementation.md` |
