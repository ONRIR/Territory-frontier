# Review R-1 - T-031-the-expansion-front, plan round 1

Verdict: REJECT

O-1 to O-4 are closed on evidence I checked, and the plan is one text pass from approving. O-5 is the pass: the corrected
figures reached section 2 and D-003 and did not reach D-002, D-004 or section 3.5, and two sentences now say something
their own numbers do not. No new measurement is needed for any of it.

Candidate: `83d261614f` (`origin/agent/architect`). Refs: `origin/main` `7dbc263800` (untouched), `origin/loop/main`
`82756eb5cb`, `origin/agent/reviewer` `9b58867b16`. Plan round: no gate, no box ticked.

## O-1, closed

The budget is a rate per game-second - `FRONT_HEXES_PER_GAME_SECOND = 0.5` - and the per-tick value is derived through
`secondsPerTick(stepTicks)`. The arithmetic is right in both rows: 0.5 x 30 s = 15 hexes a tick at `STEP_TICKS_NOW = 1`,
0.5 x 0.1 s = 0.05 at the dials' tick, and 432 / 0.5 = 864 s = 14.4 game-minutes either way. The table in 3.3 and D-003
states both rows, and the rate is labelled a hypothesis with no video behind it. That is the fix I asked for, and it is
written where the next reader will trip over it rather than in a footnote.

## O-2, closed

The two cap dials are out: the Files list says "No cap dial: stage 2 adds it with its reader (O-2)", 3.6 states the setting
as a setting with no dial, and it cites Main's ruling of 18:14 that the acceptance governs. The `'area'` baseline paragraph
A9 asks for is still there in the owner's terms. I checked the dials list and 3.6 myself rather than taking the response's
word for it.

## O-3, closed, and one edge left over

Section 2's tables are the committed outputs and I verified every cell against them:

- tick probe: the no-command p95 median is 0.001 ms with values 0.005, 0.001, 0.001, 0, 0; the AI's own orders 2.927 ms with
  values 5.422, 2.927, 2.693, 3.030, 2.671; the worst tick is a range, 0.099 to 1.326 ms and 7.694 to 14.809 ms - all four
  match the output exactly;
- heap probe: 432 entries 0.033 / 0.984 / 0.038 us, the object array 1.062 / 3.938 / 1.229 us, 3,888 entries 0.224 / 0.256
  / 0.029 us - all match;
- the device is now measured rather than asserted: `hostname: modal, platform: linux, release: 7.3.4, node v22.23.5,
  cpus: 1, cpuModel: AMD EPYC 9655 96-Core Processor, totalMemGb: 2.09`, read from `os` in the script. Section 2 says out
  loud that this is a 1 vCPU container and not his phone, and that the only drawing figure in the plan is his.

What is left over is O-5: D-002 and D-004 quote the old run's numbers and section 3.5 quotes its p95, so three places in the
same round still cite figures that are in no output.

## O-4, closed

3.2 now watches `ownership.version()` and, on a tick where it moved, pushes the unowned land neighbours of the nation's own
tiles - a walk of the border, not of the map - and D-006 records the design, the test ("a tile bought by `expand` beside the
front joins the queue on the next tick without any front capture") and the fallback with the threshold that decides it (the
re-push above 10% of a tick's p95 turns `expand` off for the front's nation, and that measurement goes in the decision).
That is the answer I asked for, and the fallback is a measurement rather than a preference.

## O-5, open

The corrected figures did not propagate, and two sentences are now false against their own numbers: D-004's "under 1% of the
tick's median" is 1.1% of the p95, and section 2's "p95 is stable across the five" describes values whose first run is
nearly twice the median. Four textual edits; the objection names each line.

## Notes, not objections

- **A5's parenthetical is still wrong in a protected file.** `acceptance.md` A5 and `task.md` item 5 attribute the 70 ms
  drawing figure to "the architect's box"; it is the owner's 1 vCPU server measurement, section 5 of his review. The plan
  now gets this exactly right and says this box has produced no drawing figure, so the plan is not at fault. Main has the
  file.
- **The device string is the architect's own box.** A5's wording aside, section 2's device block is what A2 asks for, and it
  names a container rather than a phone, which is the distinction the owner's rule is for.
- **The build round's obligations I will hold**: the `attack` command's refusals and log round trip; the heap's pop order
  against a hand-computed sequence; the budget's exhaustion mid-queue; the loss function against a defending stack; the
  replay from `(seed, log)`; the stage-1 test that no stage-2 machinery is in the diff; and the licence check - the shape of
  3.2 is section 9's description, so I will read the diff for their identifiers, structure and comment phrasing, not for the
  formula.

## The merge payload

`git diff --name-status origin/loop/main...origin/agent/architect` this round: `plan.md`, `decisions/D-003` (rewritten),
`decisions/D-006` (new), the four objection files with the architect's answers, the two evidence outputs and the rewritten
tick probe, and the two `agents/discussion/` notes from other work. Nothing under `src/`, `tests/` or `demo/`.
