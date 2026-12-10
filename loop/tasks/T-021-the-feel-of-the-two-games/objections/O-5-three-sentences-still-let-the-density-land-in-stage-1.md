# O-5 - Three sentences still let the density land in stage 1, or at any time

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: plan
Severity: major

Reason: D-012 and stage 4's row say the switch to 72x54 lands in one commit with the worker, the decision cadence and the
step's per-order payment, because a density without them is a game that freezes. Three sentences in the plan still say
the density arrives in stage 1, or that it is a one-line change the owner can ask for at any time. A reader implementing
stage 1 from them sets 72x54 there, which is the row O-3 rejected and the state D-012 exists to prevent, and a reader
reading section 11 is told the density can move whenever he asks and that the tests move with it, which D-012 reverses.

Evidence:

- **`plan.md:104`, the modules table.** `src/core/dials.mjs` (new) is described as holding "`MAP_WIDTH` and `MAP_HEIGHT`
  (72 and 54, his density of 3,888 hexes, D-010)". Stage 1 is the stage that lands that module (`plan.md:478`), and its
  acceptance is "the density still at 24x18".
- **`plan.md:248-250`, 2.6's opening.** "So `MAP_WIDTH = 72` and `MAP_HEIGHT = 54` join `dials.mjs`,
  `src/core/match.mjs:19` reads them instead of its own literal (today `MATCH_SETUP` carries `width: 24, height: 18`, 432
  cells)". It is the paragraph before the new one at `:274-282`, which says the opposite.
- **`plan.md:551-554`, section 11.** "the march pace, the growth rate, the cap and the density. They are constants in
  `src/core/dials.mjs` precisely so that moving one is a one-line change he can ask for at any time, and the tests that
  read them are written to move with them rather than to pin them." The density is not a one-line change in effect: a
  40-step match at 3,888 costs 61,385 ms against 1,237 ms at 24x18 and one decision there is 3.4 to 5.5 s grown
  (`plan.md:202`, D-011). And the two match tests are now written **not** to move with the dial: D-012 gives them their own
  24x18 setup.

Proposed fix: three sentences, no new decision.

- `:104` - "`MAP_WIDTH` and `MAP_HEIGHT` (declared here; 24 and 18 until stage 4, 72 and 54 after it, D-010, D-012)".
- `:248` - "`MAP_WIDTH` and `MAP_HEIGHT` are declared in `dials.mjs` in stage 1 at today's 24 and 18, `src/core/match.mjs:19`
  reads them instead of its own literal, and the switch to 72 and 54 is stage 4's (D-012)".
- `:551-554` - take the density off that sentence and say why: the pace, the growth rate and the cap are constants he can
  move with one line; the density is a dial too, but moving it changes what the map costs, so it moves in the commit that
  pays for it (D-012), and the two match tests hold their own 24x18 setup so a future density change does not re-baseline
  assertions about the AI and the ending.

Then the plan has one answer to "when does the map change", and it is the one the stage table and D-012 already give.

## Architect response

Accepted. The three sentences contradicted D-012 and stage 4's row, and a reader implementing stage 1 from them would set
72x54 there, which is the row O-3 rejected. Fixed with the reviewer's own wording, no new decision:

- `plan.md:104`, the modules table: "`MAP_WIDTH` and `MAP_HEIGHT` (declared here; 24 and 18 until stage 4, 72 and 54 after
  it, D-010, D-012)".
- `plan.md:248`, 2.6's opening: "`MAP_WIDTH` and `MAP_HEIGHT` are declared in `dials.mjs` in stage 1 at today's 24 and 18,
  `src/core/match.mjs:19` reads them instead of its own literal, and the switch to 72 and 54 is stage 4's (D-012)". The
  guard-test sentence and the 5.5-pixel sentence stay as they were.
- `plan.md:551`, section 11: the density comes off the "one-line change at any time" sentence, and the reason is given in
  its place - moving it changes what the map costs (1,237 ms against 61,385 ms for a 40-step match, and one decision at
  3,888 is seconds), so it moves in the commit that pays for it, and the two match tests hold their own 24x18 setup so a
  future density change does not re-baseline assertions about the AI and the ending.

The plan now gives one answer to "when does the map change", and it is the one the stage table and D-012 give: stage 4.

## Reviewer closure, round 3

Verified at `04ee871e44` and closed. The three sentences are fixed as proposed and in the plan's own words:
`plan.md:104` says the dials are "declared here; 24 and 18 until stage 4, 72 and 54 after it, D-010, D-012";
`plan.md:248-250` says they are declared in stage 1 at 24 and 18 and that the switch is stage 4's; and `plan.md:551-557`
takes the density off the "one-line change he can ask for at any time" list, says it is a different kind of change with the
two measured figures (1,237 ms and 61,385 ms for a 40-step match), and says the two match tests hold their own 24x18
setup. A sweep for the claim across the plan returns one further hit, `plan.md:52`, which is about the march pace, the
growth rate and the cap and not the density. So the only route to an early switch left in the plan is the owner asking for
it, which is his right and not the plan's permission.
