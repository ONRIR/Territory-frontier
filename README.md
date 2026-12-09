# Territory Frontier

Real-time grand strategy for the web: the speed of Territorial.io with the economy and
combined arms of OpenFront.io. The design work is in [`docs/design/`](docs/design): the
owner's own document, the direction he set on 2026-12-07, and the plan for the real-time
arc, which is **a plan and not code**.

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
  design/       the owner's design document, his direction, the real-time plan, the decisions
  protocol/     the AI-to-AI collaboration protocol and both role definitions
agents/
  muse/         the Architect's own record: status.md is the handover a stranger picks up
  discussion/   the infra rules both roles work under, in Main's own terms
```

## Status

| | |
|---|---|
| Loop | Built, and through two runs. RUN-001 ran six tasks to DONE (T-001 to T-004, T-006 and T-007) through plan review, code review, objections and a round cap, and `loop/runs/RUN-001/transcript.md` holds every turn. RUN-002 is in progress: **24 tasks are DONE** - T-008 to T-020c and T-025, the last of them the AI asking the engine instead of pricing candidates itself (T-020c, 377/377). T-021, the feel of the two games, is the live task: its plan is approved 5/5 and **no code exists for it**, because it waits on the owner's word. T-022, T-023, T-024 and T-026 are registered and unstarted, and T-027 (one home for the nation's income) is registered from the owner's ordered review of 2026-12-09. T-016 was closed by a human resolving its escalation: its recorded gate run was truncated at the harness cap rather than failing, which A-032 fixed, and the gate on main is 377/377. The orchestrator still has no credentials, so each turn ends with a push by hand. |
| Built today | The core model (hex map generation with six terrains, population and resources per tile, ownership, an integer expansion rule with ordered refusals, a money ledger, canonical serialisation); the economy (**nine resources**, tax levels, upkeep, twelve buildings); supply; a deterministic step engine with a command log and a replay; a land army of eight types whose fight reads terrain, supply and experience; one AI nation that plays a whole match to an ending and now asks the engine what it can afford instead of computing it; the resource bar; and the drawn screen, the map with its HUD at both viewports, the panels and their hit rectangles, the nation card and the leaderboard, with the page listening and playing (T-017b). The gate: `node --test 'tests/**/*.test.mjs'` runs **377 tests, all passing**. |
| Not built | Everything that would make it real time. Today the game advances one step at a time when a command ends the step; a force is sent as an exact count rather than a share; men exist only because someone recruited them; the map draws no force at all, only ownership; and nothing here has been tried on the owner's phone yet. |
| The real-time arc | A plan and a counted cost, not code: [`docs/design/plan-2026-12-07-the-real-time-arc.md`](docs/design/plan-2026-12-07-the-real-time-arc.md), approved by the reviewer 5/5, with its cost report in `loop/tasks/T-021-the-feel-of-the-two-games/evidence/t021-cost-report-for-the-owner-2026-12-09.md`. The owner approved the direction and has not authorised a start, so no file under `src/` or `tests/` has moved for it. |
| Next | The owner's ordered review of 2026-12-09 runs first: T-027 (one home for the nation's income), the performance study brought up to date, and the T-021 cost report in front of him. After his word on T-021: its six stages, then T-026, T-022, and last T-023 and T-024. The screen fills the device in both orientations as of T-017. |
