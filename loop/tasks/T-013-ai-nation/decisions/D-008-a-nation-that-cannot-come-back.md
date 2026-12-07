# D-008 - A nation that cannot come back is beaten, and what "cannot" means

**Date:** 2026-12-07
**Status:** accepted, on the owner's ruling of 2026-12-07 13:59 (quoted in `plan.md`, Revision 3)

## The rule

`docs/design/decisions.md` D-004 says a match ends on total control, a surrender or a peace vote. T-011
built total control (`mapController`). This record builds the surrender, and it is a rule of the match,
not a shape the harness imposes: **a nation with no legal path back is beaten.**

`decided()` in `src/core/match.mjs` therefore answers with one of two endings:

- `{ winner, reason: 'map control' }` when one nation owns every land tile;
- `{ winner, reason: 'surrender' }` when one nation cannot recover and the other still can.

A mutual stalemate is neither: if neither nation can gain ground, `decided()` returns `null`, because
calling either of them beaten would be inventing an outcome the board does not show.

## "Cannot recover", narrowly

Not a step count and not a tile count. A nation gains a tile in exactly two ways, and its army can only
grow while its income keeps the men (T-008's D-004: a unit costs gold every step for ever). So the
question is whether any of those three doors is still open:

1. **Expand.** Unowned land on the border of any tile it owns means `expand` can still take a tile. Open
   door: it can recover.
2. **Arm.** While `upkeep + the cheapest unit's upkeep <= income`, the army is below the ceiling its
   economy can hold, so it can still grow the force that takes a tile. Open door: it can recover.
3. **Win one fight.** Its whole army, standing on the tile it stands on, against each enemy tile it
   borders, resolved by `powerOf` - the same probe the fight itself uses. Any tile where its `P` reaches
   the defender's `P` is a tile it could take. Open door: it can recover.

With all three closed there is no legal sequence of commands that moves a tile's ownership in its favour,
which is what "no legal path back" means. `cannotRecover(state, playerId)` in `src/core/match.mjs`
implements exactly those three checks, and it owns no numbers of its own: the unit upkeep and the income
are the economy's, the powers are `powerOf`'s.

## What it does on the four measured seeds

`runMatch` with the shipped policy (`src/core/ai.mjs`), 24x18, budget 150, zero refusals throughout:

| seed | ending | step | reason |
| --- | --- | --- | --- |
| 23 | p1 | 9 | map control |
| 5 | p1 | 14 | surrender |
| 11 | p1 | 40 | surrender |
| 7 (the demo seed) | none | - | the frontier churns, see below |

## Seed 7 does not decide, and the surrender rule is right not to fire

`evidence/probe-stalemate.mjs` (this run: `node loop/tasks/T-013-ai-nation/evidence/probe-stalemate.mjs 7 200`):

```
step 75  tiles 276/124  p1 units 3  p2 units 2
step 200 tiles 276/124  p1 units 3  p2 units 2
captures {"p1":642,"p2":593}, tile-count changes 55, refusals 0
decided: null
```

The tile count freezes at 276/124 from step 75, but 1,235 tiles change hands in the same 200 steps: both
nations keep taking a frontier tile and losing it back on the next step. Neither is unable to recover -
each is capturing tiles continuously - so `cannotRecover` is false for both and the match has no ending
the model gives it. The armies are spent (3 units and 2 units), the treasuries are not (743 gold against
559 upkeep), and the fight is a churn.

**Correction to my 13:59 report to Main.** That report gave seed 7 as 399 tiles to 1 by step 125, the
loser recruiting to its income cap on one tile. Those numbers were measured before the undefended-tile
capture branch landed in `army.mjs`. On the code in this round they do not reproduce: the frontier holds
at 276/124 and the loser is never reduced to one tile. The mechanism I described was real in the revision
it was measured on; it is not the mechanism this code has, and the numbers in this record are the ones
this code produces.

## Open item for T-014: the siege rule

The churn above is a gameplay hole, not a harness problem: two armies that each keep capturing an
undefended tile and abandoning it can trade the same ground for ever, because nothing in the rules makes
holding ground cheaper than taking it, and no fight is ever forced. T-014 has to decide it. The measured
case to decide it against is the one above: seed 7, 24x18, budget 150, 276/124 held from step 75 to 200
while 1,235 captures happen, 3 units and 2 units surviving, zero refusals. Per the owner's ruling of
2026-12-07 this rule is **not** implemented in T-013.

## Consequences for T-013's acceptance

A3 asks that the harness decide a match inside its step limit, on the demo seed. Seed 7 does not decide,
and the surrender rule cannot make it decide, because seed 7 is a mutual stalemate rather than a one-sided
end. That is a question for the owner, not for this record: the criterion, the demo seed and the limit are
his to change, and T-013 does not change them on its own.

## Addendum, 14:06 - the garrison rule was tried, and what it measured

The owner authorised one attempt at the churn inside T-013: garrison captured ground, so a tile taken and
left empty cannot flip back every step. It is implemented - a stack takes one tile per step and the stack
that took a tile stays on it, in the fight rung of `src/core/ai.mjs` - and it changes nothing measurable:

| seed | before garrison | with garrison |
| --- | --- | --- |
| 23 | decided, step 9, map control | decided, step 9, map control |
| 5 | decided, step 14, surrender | decided, step 14, surrender |
| 11 | decided, step 40, surrender | decided, step 40, surrender |
| 7 | not decided, 257/143 at 40 | not decided, 257/143 at 40 |

Seed 7 at 200 steps is 276/124 either way. The reason is that the stacks doing the capturing are the front
stacks, which the march rung already keeps in place (`here <= 1`), so the empty tiles in the churn are not
abandoned by the capturer - the other nation takes back a tile the capturer never occupied. Garrisoning the
capturer cannot fix that. It stays in because it is the behaviour a player expects and it costs nothing
measurable, and the churn itself stays with T-014 as D-009 says.

## Addendum, 14:06 - a defect found while measuring: `runMatch` ignored its seed

`runMatch({ seed })` built the state from `{ ...MATCH_SETUP, ...setup }`, and `MATCH_SETUP` carries the demo
seed, so every call played seed 7 whatever seed it was asked for. Every seed table produced through
`runMatch` before this fix was the demo seed's match under four different labels - including my first
attempt to measure the garrison rule, which is why it first looked as if garrisoning broke all four seeds.
The fix passes `seed` last, and A3's test now fails if the harness stops honouring it: the seeds report
different steps and different reasons, and a seed that is silently ignored reports the demo seed's outcome.

## Addendum, 14:37 - A3's replacement criterion, decided by the owner on 2026-12-07 at 14:03

`acceptance.md` still carries A3 as "AI versus AI reaches a decided outcome within the harness's step limit on
the demo map". That wording cannot be met by this code: the demo map's own seed is the row that churns. The
owner replaced the criterion on 2026-12-07 at 14:03, and his words are:

> "If it does not decide seed 7 inside 40 steps, do not soften A3 and do not quietly pick a friendlier seed.
> Instead I am authorising this replacement criterion, which asserts more than the old one rather than less:
> A3 is decided on at least three of the four measured seeds within 40 steps, with every seed's outcome, step
> and reason printed by the harness, and the seed that does not decide named in the record as the churn case.
> Three of four deciding, with the fourth's numbers in the open, is a stronger claim than one seed that
> happens to work."

So A3, as it is measured and as the ticked box was earned, is:

- at least three of the four measured seeds decide inside the 40-step limit;
- every seed is reported by `reportMatches()` with its outcome, step, reason and the ground each nation holds;
- the seed that does not decide is named in this record as the churn case.

The four measured rows, `node --test tests/unit/match-ai-versus-ai.test.mjs`, zero refusals on every one:

| seed | board | outcome | step | reason |
| --- | --- | --- | --- | --- |
| 23 | 404 land tiles | decided, p1 | 9 | map control |
| 5 | 389 land tiles | decided, p1 | 14 | surrender |
| 11 | 386 land tiles | decided, p1 | 40 | surrender |
| 7 | the demo map, 400 land tiles | not decided | - | the churn, 257/143 at step 40 |

**Each seed builds its own map as well as its own tie-breaks**: `createState` takes the seed, so these are
four boards and not four runs on one, and each board has its own land count. The demo map's own seed is 7,
and that is the row that churns (O-9). The board column is measured, not transcribed:
`node loop/tasks/T-013-ai-nation/evidence/probe-board-tiles.mjs` prints 404 / 389 / 386 / 400 land tiles
out of 432 on the 24x18 board. The first version of this table carried 404 in all four rows, which is seed
23's number copied down the column (O-9); this commit replaces it with the four measured numbers.

`acceptance.md` itself is the requester's file and a role may only tick a box in it; recording the
replacement here is how the record stays readable without editing the criteria. Changing `acceptance.md` to
carry the replacement is an `orchestrator:` commit for the operator, not a role's edit (O-10).

## Addendum, 16:21 - the bar is re-baselined after the upkeep fix (A-020)

The addendum above set A3's bar at "at least three of the four measured seeds decide, the fourth named as the
churn case". T-015's plan round measured that bar against the corrected economy and it does not hold: charging
upkeep once gives every nation 23 more gold a step on the demo state, seed 11's nation can now pay its upkeep,
and it survives to the step limit. That is the same churn this record names for seed 7 arriving on a second
board - not a regression, and not a reason to change the fix.

The operator's ruling at 16:21 is that the criterion is what is wrong, not the fix: the design has three
endings - total control, surrender, and a draw at the step limit - and he ruled at 14:45 that a draw is a
legitimate ending rather than a failure. A criterion that demanded three of four decided was measured against an
economy that was charging twice.

A3, as `acceptance.md` now carries it and as the test measures it:

- every measured seed reaches an ending inside the 40-step limit - a decision or a draw;
- at least two of the four decide;
- the drawn seeds are named in this record as the churn cases;
- every seed is reported by `reportMatches()` with its outcome, step, reason and the ground each nation holds;
- the same seed twice gives a byte-identical final state, and a different seed gives a different match.

The drawn set is **exactly `[7, 11]`**, both churn cases. Measured by the reviewer in its own worktree, the
plan's single-line change applied and nothing else, `reportMatches([7, 5, 11, 23], STEP_LIMIT)`, zero refusals
on all eight runs:

| seed | before the fix | after the fix |
| --- | --- | --- |
| 7 | draw, step 40, tiles 257/143 | draw, step 40, tiles 258/142 |
| 5 | decided, step 14, surrender, tiles 380/9 | decided, step 14, surrender, tiles 380/9 |
| 11 | decided, step 40, surrender, tiles 370/16 | draw, step 40, tiles 374/12 |
| 23 | decided, step 9, map control, tiles 404/0 | decided, step 9, map control, tiles 404/0 |

**The bar goes back up in T-018, not here.** T-018 (churn and stalemate) carries "three of the four seeds
decided" as its own acceptance, with the siege and attrition material RUN-003 identified. The relaxation is
therefore a named debt with a task number, not a quiet lowering: nothing is retuned and no seed is dropped.

The test that asserts this bar is amended in T-015's code round, with the fix that makes it true - a test
asserting the drawn set `[7, 11]` cannot be green on `main` while the economy still charges twice, and `main`'s
gate is the thing every role submits against.
