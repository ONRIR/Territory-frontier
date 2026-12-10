# Review R-0 - T-031-the-expansion-front, plan round 0

Verdict: REJECT

Four objections, each with a fix that fits in the plan: the budget is timed in a tick the engine does not run at (O-1), the
cap curve's two dials are in a stage the acceptance says carries no cap curve (O-2), the measurement tables are not the
numbers in the outputs committed beside them (O-3), and the queue is filled only from the front's own captures while
`expand` still grows the border (O-4). The plan's shape is right and three of these are one-line answers; the fourth is a
design decision the plan has to make out loud.

Candidate: `d3bed41ce1` (`origin/agent/architect`). Refs: `origin/main` `7dbc263800` (untouched), `origin/loop/main`
`899b976427`, `origin/agent/reviewer` `60a2dd63f2`. Plan round: no gate, no acceptance box ticked, and the round's diff is
this task's `plan.md`, five decisions and four evidence files plus two of the architect's own discussion notes.

## What I read, and what I ran

Read at the candidate: `plan.md` (214 lines), `task.md`, `acceptance.md`, D-001 to D-005, both probes and both outputs.

Ran myself, on this box on 2026-12-10, the two probes from the candidate's own `evidence/` (the review worktree does not
carry that directory, so they were taken from `origin/agent/architect` and run against the worktree's `src/`):

- `front-probe-tick.mjs`: no commands p50 0.001 / p95 0.005 / worst 1.226 ms; the AI's own orders p50 1.230 / p95 4.580 /
  worst 10.991 ms, 300 ticks, 432 map tiles, seed 7;
- `front-probe-heap.mjs`: 432 entries, typed heap p50 0.032 / worst 0.830 ms / 0.037 us an operation, object array p50
  1.096 / worst 3.061 ms / 1.268 us; 3,888 entries, typed heap p50 0.214 / worst 0.278 ms / 0.027 us.

Checked in the code, not from memory: `STEP_SECONDS` and `STEP_TICKS_NOW` (`src/core/clock.mjs:22,29`), the dials
(`src/core/dials.mjs:24-25,39-42`), `garrisonLimits` under `'area'`, `ownership.version()`, and that `expand` is still
issued by the AI and still applied by the engine.

## O-1 - the budget is timed in a tick that does not exist yet

0.05 hex a tick is one hex every 20 ticks; the plan and D-003 call that "two seconds" and "14 minutes for the whole map",
which is true at the dials' 0.1 s tick. Today one step is one tick and a step is 30 s (`STEP_SECONDS = 30`,
`STEP_TICKS_NOW = 1`), so the same constant is one hex per 10 minutes and 72 hours across the map. Fix: state the budget
per game-second and derive the per-tick value through `secondsPerTick(STEP_TICKS_NOW)`, and write both numbers down. This
is T-029's O-1/O-4 in a new place.

## O-2 - the cap dials against A4 and A9

The plan adds `FRONT_CAP_CURVE` and `FRONT_CAP_COEFFICIENT` to the dials while A4 and A9 say stage 1's diff carries no cap
curve. `task.md` item 6 asks for the setting to be stated in stage 1 as a changeable setting, so the requester's own
documents disagree and the plan has resolved it toward `task.md`. It is the requester's to settle, in the acceptance file,
before the build. Both readings are written out in the objection so the choice is a sentence, not a round.

## O-3 - the tables are not the outputs

The plan's tick table (1.310 / 4.615 / 10.389 ms) is not the committed output's (1.338 / 5.225 / 13.564 ms) and not mine
(1.230 / 4.580 / 10.991 ms); the heap table differs the same way. The p95 is stable across all three and the argument
survives, but the worst tick - the figure the owner's rule singles out - moved 30% between two runs of the same code, so
one run's worst is not a figure to publish alone. Fix: quote the committed output, and report the worst tick as a range
across runs, or commit five runs and report across them.

## O-4 - the border grows by another path

3.2 fills the queue from the front's captures and rescans nothing else, while `expand` still buys tiles with gold
(`src/core/ai.mjs:352`, `src/core/simulation.mjs:65`) and the plan keeps that module. A gold-bought tile beside the border
adds neighbours the front never pushes. `ownership.version()` already reports the change, so the fix is small and testable,
or stage 1 turns `expand` off for the front's nation and says so.

## What is right, and should survive the next round

- **D-004's decision not to quantise the priority** is the shape the owner asked for: the heap was measured, it is
  microseconds against a tick, and the decision says what measurement would change it. Nothing about it needs revisiting.
- **The loss function is built and tested in stage 1** even though empty ground needs none of it, so stage 2 inherits a rule
  that has been exercised rather than a stub. The stall rule - a hex whose loss exceeds the men committed does not fall - is
  the part I would have asked for.
- **3.6 states the linear baseline in the owner's own terms** - `perTile: 3`, `total: ceil(ownedTiles x 1)`, one man an
  owned tile - and says in the plan's own words that it is not item 4. That is what A9 asks for, and the code confirms the
  arithmetic.
- **The risk section names the two-acquisition-path ambiguity** instead of hiding it, which is where O-4 comes from.
- **The licence position in 3.2 is the right one**: the priority's shape is section 9's description, the coefficients are
  ours and stated as untried. In the build round I will read the diff for a translation - their identifiers, their
  structure, their comment phrasing - rather than for the formula, and A7 says the file is named before submit.

## Notes, not objections

- **The 70 ms figure's device.** `acceptance.md` A5 and `task.md` item 5 both attribute it to "the architect's box"; the
  owner's review (section 5, his own verified mark) measured it on a 1 vCPU server. The plan gets this right - "his server
  measurement" - so the plan is not at fault and the two protected files are. Worth correcting in the acceptance so a later
  round does not quote a number from a machine it was not measured on.
- **The probes' device field is half a literal.** They print `the architect's Linux box, node ${process.version},
  ${os.cpus().length} cpus`: the node version and the cpu count are measured, the name of the machine is a string. Adding
  `os.hostname()`, `os.platform()` and `os.release()` makes the device a measurement rather than a claim, which is what A2
  asks for.

## The merge payload

`git diff --name-status origin/loop/main...origin/agent/architect`, 11 files: this task's `plan.md`, `decisions/D-001` to
`D-005`, and `evidence/` (two probes, two outputs), plus two files from other work that belong to no criterion here and
must be named in any merge: `agents/discussion/t030-registration-prepared-2026-12-10.md` and
`agents/discussion/t031-expansion-front-prepared-2026-12-10.md`. Nothing under `src/`, `tests/` or `demo/` this round.
