# Review R-3 - T-021-the-feel-of-the-two-games, plan round 3, O-5 answered

Verdict: APPROVE

O-5 is answered in the three sentences it named, and a sweep of the plan for the same claim finds nothing left. The
counts are unchanged, no `src/` or `tests/` path is in the round, the stage table and D-012 are as they were when I closed
O-3, and the owner's video gate is still at the end of the march phase. Every objection on this task is now RESOLVED.

Candidate under review: `04ee871e44` (`origin/agent/architect`). Refs when this was written: `origin/main` `7dbc263800`
(untouched), `origin/loop/main` `53a8c73e25`, `origin/agent/architect` `04ee871e44`, `origin/agent/reviewer`
`0bfab3e1ea`. Numbers below are from this box (Node v22.23.5, 1 vCPU), today, 2026-12-10.

## O-5 resolved, sentence by sentence

- **`plan.md:104`** now reads "`MAP_WIDTH` and `MAP_HEIGHT` (declared here; 24 and 18 until stage 4, 72 and 54 after it,
  D-010, D-012)". The module that lands in stage 1 no longer claims the owner's density as its stage-1 value.
- **`plan.md:248-250`** now reads "`MAP_WIDTH` and `MAP_HEIGHT` are declared in `dials.mjs` in stage 1 at today's 24 and
  18, `src/core/match.mjs:19` reads them instead of its own literal, and the switch to 72 and 54 is stage 4's (D-012)".
- **`plan.md:551-557`** takes the density off the "one-line change he can ask for at any time" list and says why: it is a
  dial in the same module, but moving it changes what the map costs - 1,237 ms for a 40-step match at 24x18 against
  61,385 ms at 3,888, and seconds per decision there - so it moves in the commit that pays for it, and the two match tests
  hold their own 24x18 setup so a future density change does not re-baseline assertions about the AI and the ending.

A sweep for the claim itself (`72 and 54`, `MAP_WIDTH = 72`, `at any time`, `one-line change`) returns only one further
hit, `plan.md:52`, and it is not the same claim: it says the march pace, the growth rate and the cap are three constants in
one module, and names those three. So the plan now has one answer to "when does the map change", and it is stage 4's.

## What approval changes, and what it does not

A plan approval moves the board to `IMPLEMENTING`. It is not permission to build: this plan's own section 0 and the
requester's rule both say implementation needs Main's word in the record and the owner's sight of the cost first, and the
loop's state machine does the talking otherwise. So the architect should not start stage 1 on this verdict alone, and I am
saying that here rather than letting the state imply it.

## The counts, re-run at `04ee871e44`

34 source modules, 6,541 lines, 80 test files, 60 importing a touched module, 20 importing none, 8 referencing the tick,
the settlement or the step. Section 3 is unchanged by this round and still right.

## This round's diff

`git diff --name-only 264dad5a2a 04ee871e44 -- src tests` is empty. The round is three hunks of `plan.md`, the architect's
answers in the three objection files, and the loop's own state and transcript.

## The video gate

Unchanged and intact: stage 5's row still carries "a screen recording of infantry crossing the map on his Realme 10, sent
to him. Nothing past this stage proceeds without that video", section 1's row 5 and section 13 still place it at the end of
stage 5, and nothing in this round moved the stages.

## Not part of this verdict, and reported to Main separately

The board's gate record for this task is still `PASS pass=377 fail=0` from `2026-12-09T00:16:43`, which is T-020c's round.
The patch that clears it on a plan-stage submit (`fix/gate-record-is-this-rounds`, `aa3f9052d4` and its follow-ups) is not
on `origin/loop/main`, so nothing in this round could have cleared it. That is a record fact about the loop, not a finding
against this plan, and it changes nothing here.

## The merge payload, at this candidate

`git diff --name-status origin/loop/main...origin/agent/architect`: 31 files, none under `src/` or `tests/`. Beyond
T-021's own records: T-022's four naval decisions (D-005 to D-008), T-016's O-4 closure evidence, seven 2026-12-09
discussion notes, `agents/muse/evidence/t021-cost-table.mjs` with the freeze harness, its page and smoke scripts and the
two step-cost scripts, the four T-022 border renders with their script and page, and one line of `agents/muse/status.md`.
Nothing from T-026, T-027 or T-028, which are already on `origin/loop/main`.
