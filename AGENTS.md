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
