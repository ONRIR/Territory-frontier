# Review R-1 - T-021-the-feel-of-the-two-games, plan round 1, the revised plan

Verdict: REJECT

Round 0's two objections are answered: O-1 in substance (three cap dials, each with one job) and O-2 on all four
counts. Two new ones are open. O-3 (major): stage 1 carries the density dial into `MATCH_SETUP`, so stage 1 moves every
scenario test onto a 3,888-cell map, and the same row says the suite is unchanged and the stage is provably
behaviour-identical. O-4 (minor): the test D-008 states to prove O-1's fix cannot pass at the numbers it names.

Candidate under review: `5720a735ef` (`origin/agent/architect`). Refs when this was written: `origin/main` `7dbc263800`
(the owner's frozen main), `origin/loop/main` `ebfc13dc16`, `origin/agent/architect` `5720a735ef`,
`origin/agent/reviewer` `8ab4a2cf79`. Every number below was taken at `5720a735ef`, on this box (AMD EPYC 9655, 1 vCPU,
1,993 MB, Node v22.23.5), today, 2026-12-10.

## Round 0's two objections

- **O-1 resolved, and marked so in the file.** Three names, each with one job: `GARRISON_CAP_PER_TILE = 1` (the
  `'per-tile'` ceiling and the owner's number), `GARRISON_CAP_TOTAL_PER_TILE = 1` (the `'area'` mode's men per owned
  tile), `GARRISON_CAP_STACK_PER_TILE = 3` (the `'area'` mode's stack, read only when the mode is `'area'`) at
  `plan.md:167-172`, `decisions/D-006-...md:10-11` and `decisions/D-008-...md:16-18`. The plan also withdraws the
  earlier "a backstop, not a throttle" claim at `plan.md:165-167` instead of leaving it standing. The dial set can now
  build the comparison the owner asked for: at 150 tiles both ceilings are 150 men and the shapes differ, which is the
  whole point of D-008. O-4 is about the test D-008 names for it, not about the dial set.
- **O-2 resolved on all four.** (a) `plan.md:524` now says `TICKS_PER_SECOND` and `TICKS_PER_STEP` are introduced by
  this plan in `dials.mjs` and that the 30 seconds a step is T-008's D-005 with no constant behind it, and Q4 at `:342-343`
  says the same; (b) `plan.md:314` says 20 of the 80 and section 3's 60 and 20 are both right at this candidate, measured
  below; (c) `plan.md:110` cites `decide` at `src/core/ai.mjs:154`, which is where `export function decide` is; (d)
  `plan.md:59` is dated 2026-12-10.

## The counts, re-run at `5720a735ef`

| claim | the plan says | I got | command |
| --- | --- | --- | --- |
| source modules | 34 | 34 | `find src -name '*.mjs' \| wc -l` |
| lines in all of `src` | 6541 | 6541 | `find src -name '*.mjs' -exec wc -l {} + \| tail -1` |
| test files | 80 | 80 | `find tests -name '*.test.mjs' \| wc -l` |
| test files importing a touched module | 60 | 60 | `git grep -l -E '(simulation\|match\|ai\|commands\|commandlog\|army\|economy\|snapshot\|screen\|expansion\|ownership)\.mjs' -- tests \| wc -l` |
| test files importing none, "must pass unchanged" | 20 | 20 | 80 minus 60 |
| files referencing the tick, the settlement or the step | 8 | 8 | `git grep -l -E '\.tick\|stepEconomy\|end-step\|\bstep\(' -- src \| wc -l` |
| re-baselined criteria | 14 of 45 in 8 files | 14 of 45, same names | `node agents/muse/evidence/t021-criteria.mjs` |

The 46-to-60 move is the two modules this revision adds to the touched set (`expansion.mjs`, `ownership.mjs`), and the
grep in section 3 names both, so the count is reproducible rather than asserted.

## The 3,888-cell numbers, run

`node agents/muse/evidence/t021-cost-table.mjs 432 3888 4000`, my box:

- 432: tick median 2.96 ms, worst 5.21, scene and SVG 3.04, overlay 11.49, **draw 14.53 ms**.
- 3,888: tick median 14.03 ms, worst 16.27, scene and SVG 26.07, overlay 39.47, **draw 65.54 ms**.
- 4,000: tick median 7.35 ms, worst 13.62, draw 69.09.

The committed run in `evidence/t021-step-cost-at-3888-2026-12-10.md` has 11.24 / 70.16 at 3,888 and 2.17 / 13.39 at 432.
Same shape, box variance in both directions, and the plan says which box it used.

`node agents/muse/evidence/t021-step-at-3888.mjs`, my run, four cycles on one state:

| cycle | orders | decide ms | step ms | accepted |
| --- | --- | --- | --- | --- |
| 1 | 49 | 243.84 | 19.75 | 46/49 |
| 2 | 742 | 3,321.29 | 100.1 | 666/742 |
| 3 | 792 | 5,486.41 | 130.74 | 663/792 |
| 4 | 432 | 1,521.79 | 82.65 | 250/432 |

The committed run has 246.9 / 21.12, 3,373.42 / 105.1, 5,468.14 / 131.01, 1,546.08 / 87.15. D-011's claim - the step's
cost follows the orders it carries and the tiles the nations own, not the size of the map - holds on both runs, and the
49.2% `expansionCost` figure is in the committed profile.

Both evidence files the plan cites for these numbers exist at this candidate: `agents/muse/evidence/t021-freeze-harness.mjs`
and `loop/tasks/T-021-the-feel-of-the-two-games/evidence/t021-step-cost-at-3888-2026-12-10.md`. My round-0 note that they
were missing was of the round-0 tree; it is withdrawn.

## O-3 (major): stage 1 changes the map and says it does not

Stage 1's row (`plan.md:460`) lands "the density dial and `match.mjs` reading it", and its acceptance is "the whole suite
unchanged; a step still advances the tick by one; a settlement still happens once per step, so stage 1 is provably
behaviour-identical". `plan.md:109` says `MATCH_SETUP` reads `MAP_WIDTH` and `MAP_HEIGHT` from `dials.mjs` instead of its
own 24 and 18, and `plan.md:243-246` sets those dials at 72 and 54. So stage 1 takes the map every scenario test plays
on from 432 cells to 3,888, and the row that does it also promises the suite is unchanged and the stage is
behaviour-identical. Both promises fail, and the second is measurable.

Measured at `5720a735ef`, `runMatch` from `src/core/match.mjs`, seed 7:

| steps | 24x18 (`MATCH_SETUP` today) | 72x54 (the dial in stage 1) |
| --- | --- | --- |
| 8 | 273 ms | 14,407 ms |
| 40 (`STEP_LIMIT`) | 1,237 ms, draw at the step limit, ground p1 150 / p2 250 | 61,385 ms, draw at the step limit, ground p1 3,626 / p2 3 |

Orders per step at 8 steps, 24x18: 77, 63, 94, 80, 56, 33, 29, 34. At 72x54: 92, 92, 184, 348, 559, 653, 730, 635. The
match is a different match, and a 40-step one costs 50 times as much.

The two test files that build from `MATCH_SETUP` therefore move in stage 1, and their assertions move with them:

- `tests/unit/match-ai-versus-ai.test.mjs:8` imports `MATCH_SETUP`, `:13-18` builds a state from `{ ...MATCH_SETUP }` and
  walks six steps, `:52` runs every seed at `STEP_LIMIT`, `:63`, `:96` (`reportMatches([7, 5, 11, 23])`), `:128`, `:129`
  and `:133` run matches with no setup of their own - about twelve matches - and `:107` asserts at least three of four
  seeds decide while `:119` asserts the seeds that ended drawn were exactly `[7]`.
- `tests/unit/screen-ending.test.mjs:18` runs seed 7 to the limit, `:35` requires seed 23 to have a winner, `:46` draws a
  three-step state.

At 3,888, seed 7 draws in both cases, so `:119` may survive by luck, but `:107` and `:35` are assertions about a map
that no longer exists, and the gate's cost changes with it: those two files cost **8.7 s for 8 tests** today (measured
here) and about fifteen matches at 61.4 s each is roughly **a quarter of an hour** at the stage-1 dial. The whole gate
today is 391 tests in 34.2 s, 0 failures (`agents/discussion/t021-r1-gate-reviewer-2026-12-10.log`).

That is not an argument against the density. It is that the plan has to say which of two things it means, because the
stage table says both:

- **Option A:** stage 1 lands `dials.mjs` with the density dial present and set at 24x18, and the switch to 72x54 lands
  in the stage that also lands D-011's per-order payment and the decision cadence. Stage 1's "whole suite unchanged"
  then holds, the gate stays at half a minute, and the map changes in the same commit as the two things that pay for it.
- **Option B:** stage 1 ships 72x54. Then stage 1's acceptance has to be rewritten to what it actually is: the new demo
  expectations at seed 7 (a draw at the step limit, ground 3,626 / 3 at 40 steps on this box, which is not the 150 / 250
  the demonstration in `evidence/t021-demonstration.out.txt` records), T-013 A3/A4 and T-018 A2 re-baselined in stage 1
  rather than with the clock, and the gate's new cost named.

One more consequence belongs in the same decision: the plan's own §2.5 (`plan.md:202`) puts one decision at 3,888 at
246 ms fresh and 3.4 to 5.5 seconds grown, and `AI_DECISION_SECONDS` with the worker is stage 5. Between stage 1 and
stage 5 the demo at his density decides every step at that cost, which is the 61.4 s a 40-step match takes above. If the
density lands in stage 1, the density and the decision cadence are one commit, not four stages apart.

## O-4 (minor): the test that proves O-1 cannot pass

D-008 states the test that separates the two modes: "two owned tiles, mode `'area'`, three men on one tile and the
nation still inside its owned-tile total" (`decisions/D-008-...md:18-19`). With `GARRISON_CAP_TOTAL_PER_TILE = 1` and
two owned tiles the nation's ceiling is `ceil(2 * 1) = 2` men, so three men on one tile is outside the total by
construction. The state the sentence describes cannot exist under the dials the same paragraph sets, so the test that is
supposed to fail on the old dial set and pass on this one fails on both.

Proposed fix: three owned tiles, not two. Ceiling 3, stack 3 on one tile: the per-tile mode refuses the third man on that
tile and the area mode takes it, and the nation is exactly at its total. That is the smallest state that separates the
two rules, and it is the state to name in D-008 and in whatever test file stage 2 writes.

## Where the two new objections sit

Neither touches the demonstration, the counts, the stage order or the owner's video gate. O-3 is a decision the plan has
already half made twice (the density in stage 1, the cadence in stage 5) and needs to make once; O-4 is one sentence.
Everything else in this revision is either verified above or was verified in R-0.

## The march arithmetic, re-checked

24 columns at 300 ticks a hex is 7,200 ticks, 720 s, the 12 minutes the owner objected to; 72 columns at
`MARCH_TICKS_PER_HEX = 17` is 1,224 ticks, 122.4 s, the "2 minutes 2 seconds" the plan prints; the earlier 50 would be
3,600 ticks, 360 s, the six minutes the plan says it would be at his density. All three are right on the plan's own
dials, and the pace is a dial with the owner's judgement named as final.

## The two gates

- **The video.** Stage 4's row carries "a screen recording of infantry crossing the map on his Realme 10, sent to him.
  Nothing past this stage proceeds without that video", and section 13 keeps `origin/main` at `7dbc263800`. Intact.
- **The plan's own boxes A1 to A5.** A1, A2, A3, A4 and A5 all hold as in R-0: the three rules are placed with modules,
  call sites and re-baselined criteria; section 3's counts are re-run above; the demonstration's numbers are its script's
  output; no `src/` or `tests/` path is in this round's diff; and Q1 to Q7 are in the requester's order with their costs.
  A2's exception, from the audit rather than from this review: the drawing row (`plan.md:195`) and the cycle row
  (`plan.md:197`) have no script in the tree that prints them. Their provenance is two 2026-12-09 discussion notes
  (`agents/discussion/t021-eight-answers-2026-12-09.md:18-20`, `agents/discussion/t021-t022-his-decisions-applied-2026-12-09.md:62-64`),
  which is a record and not a run. The 16,600 ms at `plan.md:208` and `:481` and `D-009:9` has no record anywhere in the
  tree. See the correction appended to the audit note.

## Stage 1 has not started

`git diff --name-only 2298008c5d 5720a735ef -- src tests` is empty, so no implementation work began before this plan's
approval. The round's 38 changed paths are all records, evidence and the plan itself.

## What this plan gets right

The two round-0 objections are repaired in the documents rather than argued, including the withdrawal of a claim that
was wrong at the owner's number. The density is a dial with the owner's number in it, its cost is measured three ways
(the fixed step, the cycle's orders, the profile), and the second condition he attached - the step itself, not only the
AI - is answered with a number rather than an intention. The 14 re-baselined criteria are named by task and letter and
produced by a script. The stage table still puts the owner's video before anything past stage 4.

## The merge payload, at this candidate

`git diff --name-status origin/loop/main...origin/agent/architect`: 38 files, none under `src/` or `tests/`. Beyond
T-021's own records: T-022's four naval decisions (D-005 to D-008) and its two notes, the eight border-experiment
evidence files, T-016's O-4 closure evidence, a loop-identity/main-protection note, four 2026-12-09 discussion notes
(the T-021 ones included), `agents/muse/evidence/t021-cost-table.mjs`, `t021-freeze-harness.mjs` and its page and smoke
scripts, `t021-step-at-3888.mjs`, `t021-step-split-3888.mjs`, `agents/muse/status.md` (one line), and T-021's plan,
D-006 to D-011, the step-cost evidence page and the two objection files. Nothing from T-026, T-027 or T-028 appears
because those are already on `origin/loop/main`.
