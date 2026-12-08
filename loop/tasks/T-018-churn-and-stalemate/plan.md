# T-018 - the churn and the stalemate: plan (revision 2)

Written before any code, as the task asks. Revision 1 argued an effect; this one measures it. Section 6 records Main's ruling
and what this round ships. Nothing here is claimed beyond what a command printed.

## 1. What the task says, and what the two measurements show

The task's premise, from T-013's D-008 and T-014's D-009: two armies that each keep capturing ground from the other, neither
able to hold it, so a match neither nation can lose ends at the step limit. The drawn set after A-020 is `[7, 11]`.

**Before: the four measured seeds as the engine plays them today.** The four rows come from the harness itself, not from a probe:
`reportMatches([7, 5, 11, 23], 40)`, saved at `evidence/t018-harness-four-seeds.out.txt`, and printed by
`tests/unit/match-ai-versus-ai.test.mjs:95`.

| seed | outcome | step | reason | ground p1 / p2 |
| --- | --- | --- | --- | --- |
| 7 | draw | 40 | draw at the step limit | 258 / 142 |
| 5 | decided, p1 | 14 | surrender | 380 / 9 |
| 11 | draw | 40 | draw at the step limit | 374 / 12 |
| 23 | decided, p1 | 9 | map control | 404 / 0 |

**The two churn seeds, in detail.** These two rows come from a different command,
`node agents/muse/evidence/t018-churn-probe.mjs`, whose `SEEDS` is `[7, 11]` and whose output is
`evidence/t018-churn-probe.out.txt`. It is the only source for the columns the harness does not print - men, unit types, gold,
sources, tiles at the supply floor - and it prints nothing about seeds 5 and 23, which is why the two tables are separate.

| seed | tiles p1 / p2 | men p1 / p2 | of which `supply` units | gold p1 / p2 | sources built | tiles at the supply floor |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 258 / 142 | 274 / 156 | 269 / 156 | 2087 / 1320 | 0 / 0 | 258 / 142 |
| 11 | 374 / 12 | 439 / 38 | 439 / 38 | 1536 / 256 | 0 / 0 | 374 / 12 |

Three facts in those tables are not in the record and change what the rule has to do.

**First: the drawn matches are not two armies trading ground. They are boards of supply units.** At the limit, seed 7's p1
holds 274 men of which 269 are `supply` (attack 1, defence 4) and 5 are infantry; p2 holds 156 and every one is `supply`. Seed
11's p1 holds 439, all `supply`; p2 holds 38, all `supply`. Neither side has a combat force that can take a defended tile, and
seed 7's last six steps are 11 to 28 `move` orders a step against one `build`.

**Second: nothing on the board is supplied, and nothing is besieged.** No nation builds a source on either seed, so `supplyAt`
returns the floor of 10 on every tile either nation owns. Gold is 1536 to 2087 unspent, so the failure is not poverty. The
floor is this board's normal state, not an exceptional one, and that single fact killed the first version of this rule
(section 2).

**Third: the ending rule keeps the match open, not the board.** `decided()` asks `cannotRecover` for each nation, and
`cannotRecover` tests room to arm as `bill.upkeep + cheapest <= crop.yield.gold`. With no combat units the bill is zero, so any
nation with income is deemed able to arm. Seed 11's p2 holds 12 tiles, 38 supply units and 256 gold and is declared able to
recover. T-013's D-008 states that test in its own words, as item 2 of its three doors, and D-008 is accepted on the owner's
ruling of 2026-12-07 13:59 - so the test is his sentence, not a defect in the code. This plan does not touch it. D-003 records
that, and the question it leaves for him.

## 2. The rule this plan lands, and the rule it withdrew after measuring it

**Withdrawn, because it was measured and it failed.** Revision 1 keyed the rule on the supply floor: a force on a tile at the
floor loses a man a step, a besieged or floor-supplied tile accepts no recruit, and a nation with no supplied tile accepts no
recruit anywhere. Projected on the four seeds (`evidence/t018-attrition-projection.out.txt`, first run, kept in git history at
the commit before this revision), that rule makes **all four seeds draw**, including seeds 5 and 23 which decide today. The
reason is the second fact above: with no source anywhere the floor is universal, so rule 3 refuses every recruit for every
nation from step 1, no army is ever raised, no ground is ever taken, and `decided()` returns a draw. A rule that stops the
game on step 1 is not a siege rule.

**Landed: a force cut off from home, and no recruit into a pocket.**

1. **Attrition.** A force standing on a tile with no path of friendly-owned tiles back to its own nation's start tile loses one
   man per step, taken from the largest record on that tile; a record reduced to zero is removed.
2. **No recruit into a pocket.** A recruit onto a tile with no such path is refused by the engine, with its own reason string.
3. **Nothing else.** No rule keyed on the supply floor, no nation-wide recruit ban. Supply still does what T-010 built it for -
   the fight's S factor - and siege is read as being cut off from home, which is the exceptional state the design describes.

**What the projection says it does** (`node agents/muse/evidence/t018-attrition-projection.mjs`, output at
`evidence/t018-attrition-projection.out.txt`, rules applied from outside the engine between steps, so it is evidence and not the
implementation):

| seed | before | with the rule | ground at the limit | attrition losses | recruits refused |
| --- | --- | --- | --- | --- | --- |
| 7 | draw, 40 | draw, 40 | 314 / 86 | 75 | 151 |
| 5 | decided, 14, surrender | decided, 18, map control | 389 / 0 | 9 | 260 |
| 11 | draw, 40 | decided, 24, map control | 386 / 0 | 36 | 491 |
| 23 | decided, 9, map control | decided, 9, map control | 404 / 0 | 2 | 51 |

**Three of four decide, and the projection is not the engine.** Seed 7 still draws, with p2 holding 86 tiles of which 10 are cut
off from its start. Whether the engine reproduces this table is the implementing round's measurement, and A2 is claimed only
after it does.

## 3. Where the code goes

- `src/core/attrition.mjs` (new): one exported pair, `suppliedFor({ map, ownership, playerId })` returning the set of tiles
  connected to that nation's start through its own land, and `attritionFor({ map, ownership, playerId, units })` returning the
  men lost and the records left. One entry point, the way `supply.mjs` has one, so a second definition of "cut off" cannot
  drift from this one.
- `src/core/simulation.mjs`: call it in `step`, after the settlement and before the tick, for every unit record. One call site.
- The recruit path in `src/core/army.mjs` or `simulation.mjs`: refuse a recruit onto a cut-off tile with a reason string, so the
  refusal is the engine's own and the AI's legality-by-construction keeps working.
- `src/core/match.mjs`: **unchanged.** D-008's money test stays exactly as the owner wrote it.

No seed, board, upkeep, yield or starting balance is touched (A3). No AI policy changes beyond what the rule needs: the AI asks
the engine whether a command is legal, so a refused recruit is handled by machinery that already exists.

## 4. Test plan

- `tests/unit/attrition.test.mjs` (new): a stack on a tile with no friendly path home loses exactly one man a step and the last
  record is removed; a stack on a connected tile loses none; a stack connected the long way round a friendly corridor loses none;
  a recruit onto a cut-off tile is refused with the engine's reason; a recruit onto a connected tile is accepted. Fixtures from
  the engine's own `createState`.
- `tests/unit/match-ai-versus-ai.test.mjs` (existing, this role's file): the measured table asserted, not described - all four
  seeds with outcome, step, reason and ground, and `assert.ok(decidedCount >= 3)`. The test fails if the drawn set changes in
  either direction, which is A3's "the test fails if it changes".
- Determinism (A4): the same seed twice gives a byte-identical final state via `serialize`, a different seed gives a different
  match, and `refusals` is empty on all four measured matches.
- The mutation record, in the form this repo uses: the attrition call removed from `step` must turn the attrition test and the bar
  test red, then be reverted.

## 5. Acceptance mapping

| criterion | how it is met |
| --- | --- |
| A1 | Section 2's rule, in `attrition.mjs` with one call site, measured on all four seeds with the before/after table. |
| A2 | The projection says three of four decide; the engine's own measurement in the implementing round is what the box waits on. If the engine disagrees with the projection, the record prints the engine's table and the box stays open - it is not ticked on a probe. |
| A3 | No retune: the four seeds are the record's, the setup is `MATCH_SETUP`, the drawn set is whatever the harness prints and is named in the record. |
| A4 | The determinism and legality tests above, on the same four seeds. |
| A5 | The rule as section 2 defines it, with the withdrawn floor-keyed version and the measurement that killed it in D-001, and RUN-003 recorded as void in D-002. |

## 6. Main's ruling, and what this round ships

Main ruled option 1 at 07:23 EET on 2026-12-08: **land siege and attrition, leave D-008's money test exactly as the owner wrote
it, and escalate with A2 open if the rule does not reach the bar.** The reason is the third fact in section 1: `cannotRecover`
asks a money question and calls the answer a capability, but D-008 states that test in the owner's accepted words, so the
correction is his to make and not a defect for a role to fix. The question goes to him when he is not three hours into an
all-nighter, with the probe finding and the before-and-after beside it.

**What that means for A2, stated plainly.** Revision 1 said the bar could not be reached by the rule alone, and that was true of
revision 1's rule. The rule in section 2 reaches three of four in projection, so A2 is now a live target rather than a known
failure - but a projection is not a measurement of the engine, and this plan does not claim the bar. The implementing round
measures it, the record prints the harness's table, and the box is ticked by the reviewer on that table or not at all.

**What still goes in front of the owner either way**, from the probe, with seeds named: neither nation builds a source on either
churn seed, every tile either nation owns is at the supply floor, 1536 and 2087 gold sit unspent, and seed 7's last six steps
are 11 to 28 move orders against one build. The drawn matches are boards of supply units, and that is worth more than the task.

## 7. Risks

- **The projection may not reproduce in the engine.** The rule refuses recruits the AI currently issues, so the AI's play
  changes; the engine measures the same rules with the engine's own refusals. If the engine's table differs, the record prints
  the engine's numbers, and if fewer than three seeds decide, A2 ships open and escalated as Main ruled.
- **A decided seed changes hands.** Seed 5 goes from a surrender at 14 to map control at 18 in the projection; the record prints
  what the harness says and A3 forbids retuning to keep a winner.
- **A refusal the AI did not expect.** The AI validates on a clone of the state, so a refused recruit must not break its plan for
  the step; A4's legality half asserts `refusals` is empty on all four seeds.
- **The design document has no numbers for siege and attrition.** D-001 supplies them, including the version that was measured
  and withdrawn, so a reader can see what was tried rather than only what shipped.
