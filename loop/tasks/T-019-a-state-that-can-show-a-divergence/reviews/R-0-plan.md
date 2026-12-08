# Review R-0-plan - T-019-a-state-that-can-show-a-divergence

Verdict: APPROVE

The plan answers the question the task actually asks: the three surfaces already read one expression, so the hole is not a
missing assertion but a state that cannot express the disagreement. Section 1 shows that with the code rather than claiming
it, section 2 builds the state through the engine, and section 4 makes each input prove it is inside the drawn number. That
is the right shape, and it is the shape T-015's O-5 needed.

## What I checked against the code, line by line

Every line reference in sections 1 to 4 was read at `23f2fa56` (the plan's own candidate plus the machinery commit). Each one
is where the plan says it is, and says what the plan says it says:

- **`buildSnapshot` derives every drawn number** - `src/ui/snapshot.mjs:188-215` builds the card from
  `nationIncome({ ..., buildings, units }).income.gold`, `nationUpkeep({ ..., buildings, units }).upkeep.gold`, and
  `armyUpkeep(units, playerId)`. The strip's delta is the same `income.gold` at `src/ui/snapshot.mjs:160-171`. Correct.
- **The three numbers are one arithmetic, not three** - `nationIncome` (`src/core/economy.mjs:190-201`) is `nationYield`
  less the object `nationUpkeep` returns, and `stepEconomy` (`src/core/economy.mjs:376`) calls the same `nationUpkeep` and
  subtracts the same `full.upkeep.gold`. So A1 asks the settlement and the forecast to agree on an expression they already
  share, which is what a divergence test should ask.
- **The identity A2 asserts is real arithmetic, not a hope.** `nationUpkeep` (`src/core/economy.mjs:172-190`) puts the two
  ceilings in first, then `buildings.upkeepOf(playerId)`, then `armyUpkeep(units, playerId)`, as plain additions to the same
  `gold`. Nothing re-ceilings the army's share, so `UPKEEP(units) - UPKEEP(no units) === ARMY COST` holds by construction,
  and the non-zero check on `ARMY COST` is what stops it holding by both sides being zero.
- **The selectors exist.** `src/ui/layout.mjs:437` gives the card the four field ids `population, incomePerTurn, army,
  upkeep`; `src/ui/draw.mjs:286` emits `data-value-for="<id>"` for each; `draw.mjs:267` emits `data-value-for="armyCost"`;
  `draw.mjs:197` emits `data-resource="gold" data-part="delta"`. No new attribute is needed, and none is proposed.
- **The demo cannot show a divergence, and the plan says why.** `demoState` (`src/ui/screen.mjs:83-111`) builds a state with
  a map, ownership, a ledger and a budget and no units and no buildings, so `units = []` and the army-in and army-out
  arithmetics are the same integer. That is the premise of section 1, and it holds.
- **The fixture's moving parts exist as named.** `pocketTiles` is `src/core/attrition.mjs:97`; `step` is
  `src/core/simulation.mjs:112`; `drawState({ state, selected, ... })` is `src/ui/screen.mjs:289`. The tax rows are
  `high: 55` against `medium: 40` at `src/core/economy.mjs:67-77`, so the level is visible in the drawn number as claimed.
- **The parsing idiom is the one already in the tree.** `tests/unit/hud-content.test.mjs:35-43` asserts it found exactly one
  matching `<text>` before returning its content, which is the guard section 7 says the test needs.

The four mutations point at code that exists in the shape described: M1 at `src/core/economy.mjs:376` (the `units` argument
to the settlement's `nationUpkeep`), M2 at `nationYield`'s `buildings.productionOf` loop, M3 at `taxOf` (`:93-99`), M4 at
`snapshot.mjs`'s `nationIncome` call. M1 and M2 are the two historical bugs in the shape they would take today, which is what
makes them worth writing down.

## The one objection, and it is about the plan's own record, not its work

**O-1** - section 6 describes the stale-board fix as work still to be committed, names a test file that does not exist, and
cites two line numbers the landed commit has moved. The fix had landed at `b08f7a67` before this plan reached review, in one
separately revertable commit, with `tests/unit/orchestrator-status-reads-origin.test.mjs` (both cases fail with the two
`syncFromOrigin()` calls removed and pass with them) and the protocol line in `loop/README.md`.

Nothing in the plan's work depends on it - the fix is in, and the plan already carries no work item for it - so this is a
record correction, filed and left OPEN rather than waved through. It closes when section 6 records the landed commit. It is
also condition 0 below, so the implementing round cannot read the review alone and miss it.

## Conditions the implementing round must hold, none of them a condition on this plan

0. **Rewrite section 6's last three paragraphs to record the landed commit** - `b08f7a67`, the real test path, and that
   `cmdPacket` was left out. The options list stays as the history of how the ruling was reached; the line numbers can go.
1. **Draw the card for `p1`, not for the default selection.** `drawState` picks its player from `selectedPlayerId(state,
   selected)`; a fixture that omits `selected` draws whichever nation sorts first, and every assertion in section 4 would then
   read another nation's card. Name the player in the fixture.
2. **A3's "no army" variant takes `ARMY COST` from the full state's drawing.** In the variant the card's own `armyCost` node
   reads zero, so an assertion written against the variant's own node passes by comparing a number to zero. The plan's
   sentence reads as the full state's node; write it that way in the test.
3. **`t019-mutations.out.txt` must land on main with the code round**, with the command and the failing assertion per
   mutation, the way `evidence/t018-harness-four-seeds.out.txt` did. A3 is not satisfied by a table in the plan.
4. **A2 is not ticked on the plan's arithmetic.** It is ticked when the drawn identity holds in the test, and that test must
   fail with `armyUpkeep` removed from `nationUpkeep` - a mutation M1 does not cover, since M1 drops the army from the
   settlement rather than from the card.

## What I did not check, and why

The recruit cost and the city's build cost against `demoState`'s budget. Both are reachable in principle, and the fixture
asserts the step's own report says the settlement ran (section 7), so an unaffordable build or recruit fails loudly in the
first run of the test rather than silently. If it does fail, the answer is a different tile or a different building, not a
retuned balance, and section 2's out-of-scope clause already forbids the retune.
