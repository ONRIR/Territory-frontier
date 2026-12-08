# T-018 - the churn and the stalemate: plan

Written before any code, as the task asks. The plan says which rule it lands, what the harness shows today, and the one thing
that stops the bar being reachable by that rule alone. Read section 6 first if you read nothing else: it is the ruling this plan
asks for.

## 1. What the task says, and what the harness actually shows

The task's premise, from T-013's D-008 and T-014's D-009: two armies that each keep capturing ground from the other, neither able
to hold it, so a match neither nation can lose ends at the step limit. The drawn set after A-020 is `[7, 11]`.

Measured today, on this tree, by `node agents/muse/evidence/t018-churn-probe.mjs`, output at
`evidence/t018-churn-probe.out.txt`:

| seed | outcome | step | reason | tiles p1 / p2 | men p1 / p2 | of which supply units | gold p1 / p2 | sources built | tiles at the supply floor |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | draw | 40 | draw at the step limit | 258 / 142 | 274 / 156 | 269 / 156 | 2087 / 1320 | 0 / 0 | 258 / 142 |
| 11 | draw | 40 | draw at the step limit | 374 / 12 | 439 / 38 | 439 / 38 | 1536 / 256 | 0 / 0 | 374 / 12 |
| 5 | decided | 14 | surrender | 380 / 9 | - | - | - | - | - |
| 23 | decided | 9 | map control | 404 / 0 | - | - | - | - | - |

Two facts in that table are not in the record and change what the rule has to do.

**First: the drawn matches are not two armies trading ground. They are boards of supply units.** At the limit, seed 7's p1 holds
274 men of which 269 are `supply` (attack 1, defence 4) and 5 are infantry; p2 holds 156 and every one is `supply`. Seed 11's p1
holds 439, all `supply`; p2 holds 38, all `supply`. Neither side has a combat force that can take a defended tile, and the last
six steps are 11 to 28 `move` orders a step against one `build` - marching supply units around a board neither can take. The
`recruit` rung does fire (seed 11's p1 recruits 5 to 22 a step at the end) and it raises supply units.

**Second: nothing on the board is supplied, and nothing is besieged.** No nation builds a source: `sources` is 0 for both nations
on both seeds. `supplyAt` returns the floor of 10 on every tile either nation owns, so "cut off" is not a condition that
distinguishes one tile from another - every tile is already at the floor. Gold is 1536 to 2087 unspent, so the failure is not
poverty.

**Third, and this is the one that decides the plan: the ending rule keeps the match open, not the board.** `decided()` asks
`cannotRecover` for each nation. For seed 11's p2, holding 12 tiles with 38 supply units and 256 gold, it returns false. The
reason is the room-to-arm branch in `match.mjs`: a nation is deemed able to recover while `bill.upkeep + cheapest <=
crop.yield.gold`, and with no combat units the bill is 0, so any nation with a positive income is always "able to arm". It does
not ask whether a recruit is possible, only whether the money would cover one. Both nations therefore pass, both are "able to
recover", and the match draws.

## 2. The rule this plan lands

**Siege and attrition, defined on the engine's own supply value, in `src/core/`.** The design document assigns siege and
attrition to this task (docs/design/decisions.md, the T-018 entry) and describes the intent - a besieged or cut-off tile or force
loses supply and men - but carries no numbers, so this plan supplies them and D-001 records them:

1. **A force on an unsupplied tile loses men each step.** A tile whose `supplyAt` value is the floor (10) supplies nothing. Every
   stack standing on such a tile loses one man per step, taken from the largest record on the tile, and a record reduced to zero
   is removed. The floor is the engine's own threshold, not a new number: `supply.mjs` already says 10 is "no line at all".
2. **A besieged tile cannot be reinforced.** A tile that borders an enemy-held tile and carries no source cannot receive a
   recruit. Besieged is read the same way the rest of the engine reads ground: enemy ownership on a neighbouring tile.
3. **A nation with no supplied tile cannot recruit anywhere.** If every tile it owns is at the floor, its army has nothing to eat
   and no recruit is accepted.

That is the design's rule with the numbers it left out. It is measured on all four seeds (A1), and the before/after table is the
record's own (`reportMatches`).

**What it does on the measured seeds, and why that is not enough.** Rule 1 bites hard: every tile on seeds 7 and 11 is at the
floor, so both armies lose a man per step from step 1. Rule 3 then stops both nations recruiting at all. The armies drain and the
board goes quiet. The match still draws, because rule 3 makes the two nations *unable* to arm while `cannotRecover` still reports
them able, since it reads the money and not the supply. The bar does not move without the second half in section 6.

## 3. Where the code goes

- `src/core/attrition.mjs` (new): one exported function, `attritionFor({ map, ownership, buildings, playerId, tile, units })`,
  returning the men lost and the records left, computed from `supplyAt` and nothing else. One entry point, the way `supply.mjs`
  has one, so no second implementation of "unsupplied" can drift.
- `src/core/simulation.mjs`: call it in `step`, after the settlement and before the tick, for every unit record. One call site.
- `src/core/commands.mjs` or the recruit path: refuse a recruit onto a besieged or unsupplied tile, with a reason string, so the
  refusal is the engine's own and the AI's legality-by-construction keeps working.
- `src/core/match.mjs`: the second half, if the ruling in section 6 says yes - the room-to-arm branch asks whether a recruit is
  possible, not only whether it is affordable.

No seed, board, upkeep, yield or starting balance is touched (A3). No AI policy changes beyond what the rule needs: the AI already
asks the engine whether a command is legal, so a refused recruit is handled by the machinery that exists.

## 4. Test plan

Every acceptance box gets a test that fails without the work.

- `tests/unit/attrition.test.mjs` (new): a stack on a floor-supplied tile loses exactly one man a step and the last record is
  removed; a stack on a supplied tile loses none; a tile with a source at distance 0 loses none; a besieged tile refuses a
  recruit; a nation with no supplied tile refuses every recruit. Fixtures built from the engine's own `createState`.
- `tests/unit/match-ai-versus-ai.test.mjs` (existing, this role's file): the measured table asserted, not described - all four
  seeds, each with outcome, step, reason and ground, and `assert.ok(decidedCount >= 3)`. The test fails if the drawn set changes
  in either direction, which is A3's "the test fails if it changes".
- Determinism (A4): the same seed twice gives a byte-identical final state via `serialize`, a different seed gives a different
  match, and `refusals` is empty for all four measured matches.
- The mutation record, in the form this repo uses: the attrition call removed from `step` must turn the attrition test and the
  bar test red, then reverted.

## 5. Acceptance mapping

| criterion | how it is met |
| --- | --- |
| A1 | Section 2's rule, implemented in `attrition.mjs` and called once from `step`, measured on all four seeds with the before/after table in `evidence/`. |
| A2 | The bar, back at three of four: the harness table printed by `reportMatches` and asserted in the test. **This is the box section 6 puts at risk, and the plan does not claim it is met.** |
| A3 | No retune anywhere: the four seeds are the ones the record names, the setup is `MATCH_SETUP`, and the drawn set is whatever the harness prints, named in the record. |
| A4 | The determinism tests above, on the same four seeds. |
| A5 | Siege and attrition as section 2 defines them, with the RUN-003 deferral recorded as void in D-002. |

## 6. The ruling this plan asks for

**The bar cannot be reached by siege and attrition alone, and the plan says so now rather than after the code.**

Measured: with the rule in section 2, every army on seeds 7 and 11 drains to nothing and neither nation can recruit, yet
`decided()` still reports both able to recover, because its room-to-arm branch tests affordability (`bill.upkeep + cheapest <=
yield.gold`) and not possibility. With no combat units the bill is zero, so the branch is true for any nation with income. A
nation that cannot raise a man is declared able to raise an army.

The one change that reaches the bar is in `match.mjs`: the room-to-arm branch asks whether a recruit would be *accepted*, not
whether the gold would cover it. That is not siege and attrition, it is T-013's ending rule, and it is why this plan stops here
instead of building a rule whose outcome it already knows.

Three options, and the plan's recommendation is the second:

1. **Land siege and attrition only, and report the bar still at two of four.** Honest, and the task's own rule forbids softening
   the criterion, so the task would end escalated with A2 open.
2. **Land siege and attrition, and ask for the ending-rule correction as part of this task**, with its own decision record and its
   own measured before/after: a nation that cannot recruit and cannot fight is beaten. The criterion is then met by a rule the
   design supports plus a correction to a rule that is provably wrong on its own terms - it asks a money question and calls the
   answer a capability.
3. **A wider change**: make the AI stop recruiting supply units when it has no combat force, so the drawn matches become fights.
   That is a new AI policy, which the task puts out of scope, and it would not fix the ending rule, which would still pass both
   nations.

## 7. Risks

- **The probe reads the endgame, and the rule's effect is measured at the end.** If the attrition drains armies early enough to
  change which seed wins, the outcome column moves, and A3 forbids retuning to keep a winner. The record will print whatever the
  harness says; if a decided seed changes hands, that is reported, not repaired.
- **A refusal the AI did not expect.** Rule 3 makes recruits impossible for a nation at the floor; the AI validates on a clone of
  the state, so a refused recruit must not break its plan for the step. The test asserts `refusals` is empty on all four seeds,
  which is A4's legality half.
- **The design document has no numbers for siege and attrition.** D-001 records the numbers this plan supplies; if the owner wants
  different ones, they change in one place, `attrition.mjs`.
- **The ending-rule correction could make another seed decide that the record wants drawn.** Nothing in the record asks for a
  particular seed to draw, only for the drawn set to be named, so this is reported, not prevented.
