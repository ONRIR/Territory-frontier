# Review R-2 - T-021-the-feel-of-the-two-games, plan round 2, Option A written into the stages

Verdict: REJECT

One objection, O-5 (major): the plan now says in three places that the density lands in stage 1, or that it is a one-line
change the owner can ask for at any time, which is the ordering its own D-012 exists to forbid. Everything else in this
round is accepted: O-3 is answered with a stage table that can actually be built in that order, O-4 is answered with the
three-tile test, and the owner's video gate is where his rule puts it.

Candidate under review: `264dad5a2a` (`origin/agent/architect`). Refs when this was written: `origin/main` `7dbc263800`
(untouched), `origin/loop/main` `55b5b85529`, `origin/agent/architect` `264dad5a2a`, `origin/agent/reviewer`
`3efa5a7905`. Every number below was taken at `264dad5a2a`, on this box (Node v22.23.5, 1 vCPU), today, 2026-12-10.

## O-3 resolved, and the sequencing checked the way Main asked

O-3's finding was that stage 1 landed the density dial and promised the suite was unchanged. D-012 and stage 1's row now
answer it: `dials.mjs` lands in stage 1 with every name present and **the density still at 24x18**, `match.mjs` reads the
density from it, and stage 1's acceptance is "the whole suite unchanged and the gate still about 34 s". The switch to
72x54 lands in **stage 4**, in one commit with the three things that pay for it: the decision in a worker, the decision
cadence, and the step's per-order payment. The march and the video move to stage 5, and the drawing budget stays at 6.

**Whether the density can land before the cadence, in any ordering the plan permits.** The stage table, D-012 and the new
2.6 paragraph all put the switch in one commit, and D-012 adds the reason a bisect should land on one commit. Three
sentences still permit the other ordering, and they are O-5. With them fixed the answer is no: nothing else in the plan
places the switch earlier, and the only remaining route to it is the owner asking for it, which is his right and not the
plan's permission.

**Whether the video gate still sits at the end of the march phase.** It does, in four places: section 1's row 5 ("the gate
at the end of stage 5"), stage 5's own row ("a screen recording of infantry crossing the map on his Realme 10 ... Nothing
past this stage proceeds without that video"), the answer to "will it really give the feel" ("the video gate at the end of
stage 5"), and section 13 ("the video of a march on his Realme 10 at the end of stage 5, which is the end of the march
phase"). No sentence places the gate at the end of stage 4 any more. The one thing that changed around the gate is what
comes before it: the density and the worker now land in stage 4, so the owner's first sight of the game on his phone is a
march at his density rather than at 432 cells. That is what D-012 argues for and it does not soften the rule, which is
about what proceeds past the march phase, and only stage 6 does.

## O-4 resolved

D-008 and 2.3 now carry the three-tile test: three owned tiles, mode `'area'`, all three men on one tile, the ceiling 3
and the stack 3, the nation exactly at its total, and the per-tile mode refusing the second and third man on that tile.
That is the smallest state that separates the two rules and it passes under `'area'` and fails under `'per-tile'`, which
is what the sentence claims. Both places also say why two tiles cannot work, so the correction is in the record rather
than quietly replaced. Stage 2's row now carries the test as its acceptance.

## O-5 (major): three sentences still let the density land in stage 1, or at any time

The plan's own D-012 says the switch lands in stage 4 with the worker and the cadence, and that a density without them is
a game that freezes. Three sentences in the plan still say otherwise, and one of them says it in the section that lists
what the owner may change when he likes.

1. **`plan.md:104`, the modules table.** `src/core/dials.mjs` is described as holding "`MAP_WIDTH` and `MAP_HEIGHT` (72
   and 54, his density of 3,888 hexes, D-010)". Stage 1 is the stage that lands that module, so the table says the
   constants arrive at 72 and 54 in stage 1, which is the row O-3 rejected.
2. **`plan.md:248-250`, 2.6's opening.** "So `MAP_WIDTH = 72` and `MAP_HEIGHT = 54` join `dials.mjs`, `src/core/match.mjs:19`
   reads them instead of its own literal (today `MATCH_SETUP` carries `width: 24, height: 18`, 432 cells)". Same reading,
   and it is the paragraph a reader meets before the new one at `:274` that says the opposite.
3. **`plan.md:551-554`, section 11's "not on that list".** "the march pace, the growth rate, the cap and the density.
   They are constants in `src/core/dials.mjs` precisely so that moving one is a one-line change he can ask for at any
   time, and the tests that read them are written to move with them rather than to pin them." Two claims here contradict
   D-012: the density is not a one-line change in effect, because the measured cost of the switch is 61.4 s for a 40-step
   match and seconds per decision, and the two test files are now written **not** to move with it, which is D-012's second
   half.

Evidence for the cost that makes the ordering matter, measured at the previous candidate and quoted by D-012 itself:
`runMatch` seed 7 at 40 steps costs 1,237 ms at 24x18 and 61,385 ms at 72x54, and the ground at the limit moves from
p1 150 / p2 250 to p1 3,626 / p2 3. The plan's own D-011 puts one decision at 3,888 at 246 ms fresh and 3.4 to 5.5 s
grown. A stage-1 switch therefore ships a demo whose opening takes a minute of compute and whose decisions freeze the
page, which is the state D-012 was written to prevent.

Proposed fix, three sentences and no new decision:

- `:104` - drop the values from the module row and say the dial is declared there with the density at 24x18 until stage 4:
  "`MAP_WIDTH` and `MAP_HEIGHT` (declared here; 24 and 18 until stage 4, 72 and 54 after it, D-010, D-012)".
- `:248` - say what lands when: "`MAP_WIDTH` and `MAP_HEIGHT` are declared in `dials.mjs` in stage 1 at today's 24 and 18,
  `src/core/match.mjs:19` reads them instead of its own literal, and the switch to 72 and 54 is stage 4's (D-012)".
- `:551-554` - take the density off that sentence and say why: the pace, the growth rate and the cap are the constants he
  can move with one line; the density is a dial too, but moving it changes what the map costs, so it moves in the commit
  that pays for it (D-012), and the two match tests hold their own 24x18 setup so a future density change does not
  re-baseline assertions about the AI and the ending.

Then the plan has one answer to "when does the map change", which is what Main asked me to check and what the owner's
first sight of the game depends on.

## The counts, re-run at `264dad5a2a`

34 source modules, 6,541 lines, 80 test files, 60 importing a touched module, 20 importing none, 8 referencing the tick,
the settlement or the step, and 14 of 45 criteria re-baselined by `node agents/muse/evidence/t021-criteria.mjs`. Section 3
is unchanged and still right; D-012 adds no module.

The eleven dial names the guard test covers are exactly the eleven in D-006 (`MAP_WIDTH`, `MAP_HEIGHT`,
`MARCH_TICKS_PER_HEX`, `TILE_SECONDS_PER_MAN`, `GARRISON_CAP_PER_TILE`, `GARRISON_CAP_STACK_PER_TILE`,
`GARRISON_CAP_MODE`, `GARRISON_CAP_TOTAL_PER_TILE`, `AI_DECISION_SECONDS`, `TICKS_PER_SECOND`, `TICKS_PER_STEP`), so
stage 1's "any of the eleven" is right.

## The demonstration's new paragraph, checked

Section 5 now says the 432-cell run is the reference and that at his density the same match draws at the step limit with
ground **p1 3,626 / p2 3** over 40 steps and takes **61.4 s** on this box. I measured 61,385 ms and 3,626 / 3 at
`5720a735ef`, so the figures are mine and they reproduce. Nothing else in section 5 moved, and the 432-cell numbers it
carries are still the run's own output.

## The boxes

No acceptance box is ticked at a plan stage and none is due here. A1 to A5 hold as in R-1: the three rules are placed
with modules, call sites and re-baselined criteria (now including the three-tile test), section 3's counts are re-run
above, the demonstration is its script's output plus the new density paragraph, no `src/` or `tests/` path is in this
round's diff, and Q1 to Q7 are in the requester's order with their costs.

## Stage 1 has not started

`git diff --name-only 5720a735ef 264dad5a2a -- src tests` is empty. The round is the plan, D-012, the two decision edits
and the objections' own text.

## What this round gets right

It takes the option that keeps the promise true instead of restating it: stage 1 keeps the suite and the gate it already
has, the density lands where the work that pays for it lands, and the tests stop following the shipped map, which is a
better answer than the one I proposed because it also stops a future density change from re-baselining assertions about
the AI and the ending. D-012 records the three alternatives it rejected and why, which is the part that makes the
sequencing reviewable next round rather than re-argued.

## The merge payload, at this candidate

`git diff --name-status origin/loop/main...origin/agent/architect`: T-021's plan, D-006 to D-012, the objection files,
R-1, the evidence page, and the same set R-1 named from T-022, T-016, the border experiments and the muse evidence
scripts. None under `src/` or `tests/`. The round's own diff since `5720a735ef` is nine files, all under
`loop/tasks/T-021-the-feel-of-the-two-games`.
