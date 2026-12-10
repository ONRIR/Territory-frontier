# Review R-0 - T-021-the-feel-of-the-two-games, plan round, the rewritten plan

Verdict: REJECT

Two objections, both open: O-1 (major) - the area cap's dials cannot build the comparison the owner asked for - and O-2 (minor) - four claims about the tree are from the tree before this round. Everything else in this document holds, and the sections below are what I re-ran rather than read. This file replaces the R-0 APPROVE of 2026-12-08 (`5af862abb4`); that review was of a different plan, and its text is in the history.

Candidate under review: `2298008c5d`. Every number below was taken at that commit, on this box (AMD EPYC 9655, 1 vCPU, 1,993 MB, Node v22.23.5), today, 2026-12-10.

## The counts, re-run

| claim | the plan says | I got | command |
| --- | --- | --- | --- |
| source modules | 34 | 34 | `find src -name '*.mjs' \| wc -l` |
| lines in all of `src` | 6541 | 6541 | `find src -name '*.mjs' -exec wc -l {} + \| tail -1` |
| test files | 80 | 80 | `find tests -name '*.test.mjs' \| wc -l` |
| test files importing a touched module | 46 | 46 | `git grep -l -E '(simulation\|match\|ai\|commands\|commandlog\|army\|economy\|snapshot\|screen)\.mjs' -- tests \| wc -l` |
| files referencing the tick, the settlement or the step | 8 | 8 | `git grep -l -E '\.tick\|stepEconomy\|end-step\|\bstep\(' -- src \| wc -l` |
| re-baselined criteria | 14 of 45 in 8 files | 14 of 45, same names | `node agents/muse/evidence/t021-criteria.mjs` |

Section 3's table is right at this candidate, including the fourteen criteria named by task and letter: T-003 A6 and A10, T-011 A1 and A3, T-013 A3 and A4, T-014 A2 and A6, T-015 A1, A2 and A3, T-016 A4, T-017b A2, T-018 A2. Q1's own copy of the test-file count is not - that is item (b) of O-2.

## The call sites

Right at this candidate: `match.mjs:19` is `MATCH_SETUP` with `width: 24`; `match.mjs:104` is the harness's `for (let round = 0; round < steps; ...)`; `simulation.mjs:112` is `export function step(`; `:82` is the `end-step` branch; `commands.mjs:64-65` is the positive-integer count validation for `recruit` and `move`; `army.mjs:149` is `export function move`; `snapshot.mjs:199` is inside the army total the card prints. One is wrong: the table's `ai.mjs` row cites `decide` at `:135`, and at this candidate `export function decide` is at `:154` (`:135` is `export function isExpansionCandidate`). It was 135 at `0ba7fd2550`, the tree the earlier review checked. That is item (c) of O-2.

## The demonstration (A3), run

`node agents/muse/evidence/t021-share-and-clock.mjs` runs in 1.9 s and reproduces the plan's numbers: 40 steps, a draw at the limit, **1970 orders** with 29 at the fewest, **49.25** the mean and 94 the most, two settlements a step, **1190 stack observations** with the largest stack 95, 400 land tiles with p1 at 150 and p2 at 250 at the end and p1's army at 218 men, **372.075 gold a step** and **12.4025 a second**, **21.1 gold lost by flooring over the match (4.3%)**, an SVG of **201,333 bytes** at 393x852 (201,277 at 844x390) with 77 text elements, and p1's 83 men in 20 stacks at tick 12 with none of them drawn on the map. My timings differ in the way the plan already says a reviewer's box does: 3.20 ms a step at the median and 62.94 us a command against the committed run's 2.88 ms and 64.4 us, and 25.04 ms a redraw against 24.96.

The share table is the script's own output, not a hand-made table: 1026 of 1190 stacks are not a whole number of men at 25%, and 591 would send nothing without the floor of one.

## The AI worst case, re-measured with the plan's own harness

The plan's fourth point rests on one number and the plan names `agents/muse/evidence/t021-freeze-harness.mjs` beside it. That file is a module, not a runnable command, so I ran it: `runCase` from the harness with the candidate's own `createState`, `decide` and `step`, `setImmediate` as the frame clock and a no-op draw, cases `432-one` and `4000-one` at the harness's own cycle counts.

- **4,000 / one nation**: cycle 1, on the fresh bench state, **142.42 ms**; cycle 2, after the AI's **739 orders** (739 accepted) grew the nation from 1,095 to **1,833 owned tiles**, **4,978.55 ms**; the step after it 97.46 ms.
- **432 / one nation**: 35.36 ms, then 65.11 ms, then 58.93 ms, as the nation grows from 155 to 336 tiles.

The plan's 138 ms and 4,834 ms hold within a few per cent, the shape is exactly the plan's (1,833 owned tiles, 738 orders), and the conclusion - the decision is seconds once the AI has expanded, and the cost follows owned tiles rather than map size - is not a table artefact. The number is sound; only its provenance in the document is a module name rather than a command, which is a note and not an objection, because I reproduced it.

## The pace arithmetic, and the sixth point

24 hexes at `MARCH_TICKS_PER_HEX = 50` is 1,200 ticks, which is 120 s at 10 ticks a second; today's 300 ticks a hex is 7,200 ticks, 720 s, which is the 12 minutes the owner objected to. Both figures are right on the plan's own dials. The video gate is in the stage table with the words that close it - "Nothing past this stage proceeds without that video" - and section 13 keeps `main` at `7dbc2638` with every commit landing on `loop/main`. `git diff --name-only e1287d1 2298008c5d -- src tests` is empty, and the round's own commit `8aa87b335a` touches five files, all under `loop/tasks/T-021-the-feel-of-the-two-games`.

## The boxes

- **A1 - ticked.** The three rules are placed in 2.1, 2.2 and 2.3 with their modules, call sites and the criteria they re-baseline, named by task and criterion; the untouched hex modules are named too. O-1 is about the dial set for the cap's alternative, not about whether rule 3 is placed.
- **A2 - ticked.** Section 3, and every count in it re-run above with its command.
- **A3 - ticked.** Section 5, and I ran the script: the numbers are its output.
- **A4 - ticked.** No `src/` or `tests/` path in the round's diff.
- **A5 - ticked.** Q1 to Q7 in the requester's order, each with its counted cost where a cost applies. Q1's stale test-file count is O-2 (b) and does not change the answer it gives.

## What this plan gets right

The six points of the mandate are answered in one table and each answer is placed in a section; the three dials, the pace, the cap, the worker and its fallback each have a decision record with the alternatives it rejected; the two numbers the owner will judge (the pace and the cap) are dials with tests that move with them rather than pin them; and the stage table puts the owner's video before anything past stage 4. The two objections are repairable inside the plan and neither touches the demonstration, the counts or the stage order.
