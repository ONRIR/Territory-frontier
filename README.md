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
| Loop | Built, and through one full cycle. RUN-001 ran six tasks to DONE - T-001 to T-004 and T-006 to T-007, with the portrait task registered as T-005 and renumbered to T-007 before it ran - through plan review, code review, objections and a round cap, and `loop/runs/RUN-001/transcript.md` holds every turn with the state `loop/state/board.json` reached. The orchestrator still has no credentials: each turn ends with a push by hand. |
| Game | After RUN-001: the core territory model (map generation with six terrains and population and resource per tile, ownership, an integer expansion rule with ordered refusals, a money ledger, canonical serialisation), the hex renderer with a contain-fit camera, the HUD at both viewports with every panel and hit rectangle, map overlays with non-overlapping labels and icons, and the portrait composition. 131 tests pass. What does not exist yet is anything that advances a game: the build buttons and the turn control are hit rectangles, the turn number is demo data, and two card fields are marked PLACEHOLDER. |
| Next | RUN-002, registered as T-008 to T-014: the playable core loop - economy, buildings, supply, a deterministic step engine, land army and combat, one AI nation, and the screen wired to that state. |
