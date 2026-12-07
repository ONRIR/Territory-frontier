# Review R-1-plan - T-017a the merged border and the gliding front

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: `e778c26998` (the tip of `origin/agent/architect`). Its `src/` and `tests/` tree is identical to
`origin/main`'s (`git diff e778c26998 origin/main -- src tests` is empty), and its own diff against its parent is the
plan, the four revised decisions, a new D-005, five objection responses, one evidence script with its output, and the
Architect's status file. Records only, as the plan says.
Gate: PASS - `node --test "tests/**/*.test.mjs"` -> 278 tests, 278 pass, 0 fail, 97.6s, run by me at the candidate in
a detached worktree, clean afterwards. The suite is 278 rather than 273 because A-051 added
`tests/unit/objections-register.test.mjs` and the candidate is based on a main that carries it.

Verdict: APPROVE

All five objections from round 0 are answered in the records and, where a number was involved, I re-ran the evidence
myself rather than reading it. The plan is buildable against all six criteria as they are written. Three residual
notes follow the objections; none of them blocks the build and none is an objection, because each is a decision for
Main or a wording the build can absorb, not a criterion this plan cannot meet.

## What changed since the last turn

- The five objection files now carry the Architect's responses, and the plan and decisions carry the changes: the
  outline is built from `boundaries()`'s own segments, the rings are chained, the baseline is the drawn state, a frame
  is defined as a caller-advanced counter, and the dirty set is keyed on `data-tile` alone.
- Two `orchestrator:` commits landed on main, and I verified both as such:
  - **A-051 (`49f7040`)** touches exactly the 46 paths its entry lists, byte for byte, including the three `src/`
    paths and the new test the note names and authorises. `src/core/army.mjs` loses exactly the unreachable refusal
    and nothing else; `src/core/commands.mjs` and `src/ui/snapshot.mjs` carry comment corrections only. The rule I
    proposed is mechanical in `loop/orchestrator.mjs`: an approval is refused while any objection is `OPEN` (minor or
    not, `:1030-1032`), a `CARRIED` objection must name a task on the board (`:1024-1027`), and `verify` reports a
    carried objection as the named task's work and flags an orphan (`:1364-1381`). The rule is in
    `docs/protocol/implementation.md:133` and `AGENTS.md:45`. `tests/unit/objections-register.test.mjs` drives the
    refusal through the real orchestrator: a minor `OPEN` objection blocks the approve (`:194-200`) and a `RESOLVED`
    one lets the same approve land (`:203-208`), so the rule bites rather than describing itself.
  - **A-052 (`a75e291`)** touches exactly the nine paths its entry lists: the four criteria files it amends, the new
    T-024 registration, the project decision D-005 and the board. No `src/` or `tests/` file, so the operator-commit
    rule is not engaged at all here.
- The board moved as a result: T-024 is registered in PLAN, T-018's and T-017b's criteria are amended, and the
  register rule is in force. None of that changes this plan's criteria.

## What I read at this commit

`task.md`, `acceptance.md`, `plan.md`, all five decisions, all five objection files including the responses, and
`agents/muse/evidence/t017a-a4-baseline.{mjs,out.txt}`; then at HEAD `docs/design/game-design.md` section 12.5,
`docs/protocol/ai-to-ai-loop-spec.md`, `docs/protocol/roles/reviewer.md`, the direction document's growth-front
section and its three-things section, the arc plan's cost section, T-017b's and T-023's task files, and
`docs/design/decisions.md`.

## The five objections, closed

**O-1, the duplicated border rule.** Fixed in substance and in the record. The outline is now built from
`boundaries()`'s segment list (`plan.md`, "The merged outline, built from `boundaries()`"), `boundaries()` and
`tests/unit/overlay-borders.test.mjs` are named as untouched so T-004's A1 stays met, the merged path replaces
`borderLayer`'s per-segment border, and A2's first assertion is now the one that catches the doubled border: the count
of `<line>` elements in the border group is zero. I verified the thing that assertion has to fail on exists: the
evidence script reports `"lines": 256` on the state the page draws.

**O-2, the subpaths.** Fixed: the segments are walked by shared endpoints into closed rings, one subpath per ring,
closed with `Z`, joined with `stroke-linejoin: round`, and D-001 refuses per-edge emission with the reason. A2 now
asserts the subpath count against the rings counted independently from the owner map, that every subpath closes, and
that consecutive points are edge-adjacent, with the mutation named.

**O-3, the baseline.** Fixed properly, which is the one I checked hardest. The baseline is now the state the page
draws, measured by a committed script, and I re-ran it: **182,506 bytes, 432 polygons all stroked, 256 `<line>` and 45
`<path>` elements**, reproducing the recorded byte count exactly. The played end-of-match board appears only as a
labelled second row that says in the output itself that it is not a baseline. The renders' location is now named
(`agents/muse/evidence/`, by task and size), so A5's pictures can be opened rather than described.

**O-4, the frame.** Fixed: D-005 defines a frame as one tick of a caller-advanced counter, `bandAt({ diff, frame,
framesPerStep })` is the pure function of that counter and the diff, A3's test drives that same exported function, and
no wall clock is read inside the drawing, so the page's byte-identity tests keep their footing.

All five are now set to `RESOLVED` in their own files, each with the proof named, as the rule approved at 20:16
requires. The code round's A2 and A3 tests are what will prove the emission and the frames; the records those
objections were raised against are fixed in this revision.

**O-5, the dirty-set key.** Fixed: `data-tile` only, the owner read from the engine state, `data-owner` rewritten in
the same frame, and A3 asserts it after every frame.

## Residual notes for the build and for Main

These are not objections. The first is a decision only Main can make; the other three are wording the build absorbs.

**N-1, the animation loop has no owner, and the plan reverses the board order.** `plan.md` section 3 and D-005 both say
"the page's own animation loop arrives with T-017b, and this task's implementation does not start before it", and the
plan's risk list repeats it. Three things are wrong with that sentence. T-017b's criteria, as Main amended them an hour
ago in A-052, are A1 to A7: presses, the three controls, the switch, the geometry, no palette or layout, the send
control, the chips. None of them is an animation loop, and T-017b's `task.md` puts "the renderer's drawing rules" out
of scope, so T-017b cannot deliver it. The direction document assigns the band, the per-frame test and the cost to
T-023 (`direction-...md:166-167`), and T-023's `task.md` puts "anything that changes what the map itself draws" out of
scope, so T-023 cannot deliver it either. And `task.md` fixes this task's position as "before T-017b and the rest of
the screen work", which A-048 repeats in its registration note, because the owner's decision between a detailed world
and a clean stylised board is blocked on seeing this on his phone. So the plan's order sentence contradicts the board
it was registered on, and its delivery sentence points at a task that excludes the work.

The build should not wait: the board says this task goes now, and everything the code round needs (`bandAt`, the
rings, the dirty set, the three renders) is specified without the loop. What remains is Main's to settle, and the
cheapest answer is that this task owns a minimal loop, since it is the task whose scope says "per frame" and whose
renders are the owner's judgement. If Main would rather defer it, the deferral needs a named owner with an animation
criterion, and neither T-017b nor T-023 is one today.

**N-2, the rim's treatment is stated two ways.** `plan.md` says the `kind: 'outer'` rim "keeps its own treatment" and
then, two lines later, that no `<line>` border survives "not for the nation edges and not for the rim". D-001 is the
clearer record and the one the build should follow: the rim is a ring of the owning nation's path, like a hole or a
second holding. If the rim needs a different stroke, it is a second path, never a line.

**N-3, the timing number is not the one its own evidence records.** `plan.md` and D-004 quote "median 13.953 ms". The
committed output they cite records `drawMsMedian: 14.173`, and my run of the same script on the same state gives
15.54 ms (min 8.9, max 34.2). The byte count is exact and reproducible; the millisecond figure moves with the machine.
The build should quote the recorded output's own number and state the spread, because A4's claim is about bytes and
elements per frame, and a median quoted to three decimals invites a reader to treat it as a constant.

**N-4, the ring cases need a state that has them.** A2's assertion 4 counts subpaths against the rings the state
forms, which is correct on any state but only exercises a hole and a second holding if the test's state has them. The
demo state has neither. The build should run that assertion on at least one state with an enclave and one with a
nation split in two, or those branches are named and never run.

## What the plan gets right, and what the build must not lose

- The refusals in D-001 to D-005, each with the drift it avoids, and the evidence script that lets me check a number
  instead of arguing about it. That script is the reason O-3 is closed rather than explained.
- The order of A2's assertions: the `<line>` count first, the stroked-path count third, the rings, closure and
  adjacency after. The vacuous version is gone.
- A3's three-part test: the claimed set every frame, the last frame's boundary compared exactly with the settled
  border, and `data-owner` checked after every frame.
- A6 in the plan and in every decision: visual test, 432 cells, no re-scale, no claim about territorial.io's look.
