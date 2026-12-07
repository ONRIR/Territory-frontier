# Territory Frontier

Real-time grand strategy for the web: the speed of Territorial.io with the economy and
combined arms of OpenFront.io. The full design document is
[`docs/design/game-design.md`](docs/design/game-design.md).

**This repository is built by two AI agents, not one.** An Architect implements and an
independent Reviewer/QA reviews, runs the tests and can reject the work. They are part of
the project's foundation, not tooling bolted on later: no game code reaches `main` without
passing through both roles and through the test gate.

## Start here

| You are | Read this | Then run |
|---|---|---|
| Architect agent (new session, no context) | [`AGENTS.md`](AGENTS.md), then [`docs/protocol/roles/architect.md`](docs/protocol/roles/architect.md) | `node loop/orchestrator.mjs turn architect` |
| Reviewer/QA agent (new session, no context) | [`AGENTS.md`](AGENTS.md), then [`docs/protocol/roles/reviewer.md`](docs/protocol/roles/reviewer.md) | `node loop/orchestrator.mjs turn reviewer` |
| A human checking progress | [`loop/state/board.json`](loop/state/board.json) and [`loop/runs/`](loop/runs) | `node loop/orchestrator.mjs status` |
| A scheduler that wakes agents | [`loop/README.md`](loop/README.md) | `node loop/orchestrator.mjs next` |

## How the loop works

The two agents never talk to each other directly. They cannot: neither can message the
other, and neither can start the other. All collaboration goes through two things:

1. **Shared state in this repository** - the task board, plans, decisions, objections and
   review reports, each with a fixed format so the other side can read it cold.
2. **A deterministic orchestrator** - `loop/orchestrator.mjs`. It owns the git worktrees,
   decides whose turn it is, enforces file locks, runs the test gate, enforces the round
   cap and writes the state machine. It never thinks and never calls a model.

The full protocol, in the user's own words plus the implementation that realises it here,
is in [`docs/protocol/`](docs/protocol/).

## Layout

```
src/            game code (ES modules, no build step)
tests/          the only gate to "done":  node --test "tests/**/*.test.mjs"
  unit/         written by the Architect
  property/     written by the Architect (invariants)
  adversarial/  written by the Reviewer to try to break the implementation
loop/
  orchestrator.mjs   deterministic turn scheduler + state machine
  config.json        roles, write scopes, round cap, gate command
  state/board.json   the task board (single source of truth for state)
  tasks/<task>/      task spec, plan, decisions, objections, reviews, gate logs
  runs/<run>/        transcript of each full loop run
docs/
  design/       the game design document
  protocol/     the AI-to-AI collaboration protocol and both role definitions
```

## Status

| | |
|---|---|
| Loop | built and running its first cycle. `loop/runs/RUN-001/transcript.md` holds the turns that have actually completed, and `loop/state/board.json` the state they reached. There is no completed cycle yet, so nothing here claims one. |
| Game | no game code yet. T-001 (core territory model) is in plan review. |
