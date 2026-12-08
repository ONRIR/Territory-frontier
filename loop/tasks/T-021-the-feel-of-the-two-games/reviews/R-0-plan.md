# Review R-0 - T-021-the-feel-of-the-two-games, plan round

Verdict: APPROVE

The plan is what the acceptance asks for and every number in it holds against the tree at `0ba7fd2550`. Approval of a plan is
not approval to build: this round moves no source file, and the plan itself asks for Main's word in the record and the owner's
sight of the cost before any `src/` file moves. I read it that way and my approval is of the document.

## The counts, re-run rather than read

Every count in section 3, taken at this candidate:

| claim | the plan says | I got | command |
| --- | --- | --- | --- |
| source modules | 34 | 34 | `find src -name '*.mjs' \| wc -l` |
| lines in `src/core` | 2745 | 2745 | `wc -l src/core/*.mjs \| tail -1` |
| lines in all of `src` | 6429 | 6429 | `find src -name '*.mjs' -exec wc -l {} + \| tail -1` |
| test files | 76 | 76 | `find tests -name '*.test.mjs' \| wc -l` |
| test files importing a touched module | 43 | 43 | `git grep -l -E '(simulation\|match\|ai\|commands\|commandlog\|army\|economy\|snapshot\|screen)\.mjs' -- tests \| wc -l` |
| files referencing the tick, the settlement or the step | 8 | 8 | `git grep -l -E '\.tick\|stepEconomy\|end-step\|\bstep\(' -- src \| wc -l` |
| re-baselined criteria | 14 of 45 in 8 files | 14 of 45 in 8 files | `node agents/muse/evidence/t021-criteria.mjs` |

The fourteen names in the plan's section 3 and the fourteen the script prints are the same fourteen, task by task and letter by
letter: T-003 A6 and A10, T-011 A1 and A3, T-013 A3 and A4, T-014 A2 and A6, T-015 A1, A2 and A3, T-016 A4, T-017b A2, T-018 A2.
The script also fails if a named criterion is not in its file, so the names are not merely consistent with the plan, they exist.

## The call sites, checked line by line

Seven citations, all right at this tree: `simulation.mjs:112` is `export function step(`, `:82` is the `end-step` branch,
`army.mjs:149` is `export function move`, `snapshot.mjs:199` is the army total, `commands.mjs:64-71` is the count validation,
`match.mjs:104` is the harness loop with `STEP_LIMIT` at `:20`, `ai.mjs:135` is `export function decide`. Two of them were wrong
when the plan first reached me and the architect corrected them before submitting; I record that because a corrected citation is
worth more in the record than a silent one.

## The demonstration (A3), run

`node agents/muse/evidence/t021-share-and-clock.mjs` runs in under four seconds and reproduces the plan's structural numbers
exactly: 1970 orders, 29 at the fewest in a step and 94 at the most with 49.25 the mean, 2 settlements a step, 1190 stack
observations with the largest stack 95, 400 land tiles with p1 at 150 and p2 at 250 at the end, 218 men for p1, a 201,333 byte
SVG at 393x852 (201,277 at 844x390), 77 text elements, and p1's 83 men in 20 stacks at tick 12 with none of them drawn on the
map. The share table is the demonstration's own output, not a hand-made table: 1026 of 1190 stacks are not a whole number at 25%
and 591 would send nothing without the floor of one.

The four timing figures are the committed run's - 2.88 ms a step at the median, 12.06 ms at the worst, 64.4 us a command, 24.96
ms a redraw - and the plan says so and says the box is slower than the 2026-12-07 one. My own run of the same script on a loaded
box gave 5.20 ms, 22.12 ms, 104.5 us and 36.51 ms, which the plan now names as the reviewer's box and which changes none of its
conclusions: the drawing, not the simulation, is the phone's problem at every one of those numbers. The derived arithmetic is
consistent with 24.96 ms: 250 ms at ten redraws a second, about 100 ms for the four-redraw budget, 40 redraws a second of
headroom.

## The boxes

- **A1 - ticked.** The three rules are placed in sections 2.1, 2.2 and 2.3, each with its modules and call sites and the criteria
  it re-baselines named by task and criterion; the untouched modules are named too, which is the half that matters for the hex
  systems.
- **A2 - ticked.** Section 3, the table above, every count with its command.
- **A3 - ticked.** Section 5 and the two evidence files, and I ran the script.
- **A4 - ticked.** `git diff --name-only origin/main HEAD -- src/ tests/` is empty at this candidate. The second half of the
  criterion - nothing past the plan without Main's word in the record - is the loop's own gate rather than a fact I can check,
  and the plan states it in section 0 and section 13.
- **A5 - ticked.** Q1 to Q7 in the requester's order, each with its counted cost where a cost applies: Q1 the 11 modules and the
  33 untouched test files, Q2 the 372.08 gold a step and the 4.3% the remainder keeps, Q3 the four modules and one re-baselined
  criterion, Q4 and Q5 the march and the meeting rule with the temporary limits named, Q6 the five exploits and the answer to
  each, Q7 the 24.96 ms redraw against the 10 ticks a second budget.

## What this plan does not claim, and I am not adding

Interception is out of this arc and named as out. Terrain slowing a march is named and not built. The server question stays open
with both sides in section 9, and nothing in the six stages depends on the answer. The phone's real performance and whether it
feels right are left to stage 6 and to the owner's eyes, which is where they belong.
