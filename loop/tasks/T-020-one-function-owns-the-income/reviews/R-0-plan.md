# Review R-0-plan - T-020-one-function-owns-the-income

Verdict: APPROVE

The plan answers the finding it was written for, and it answers the one I brought against it without softening either. Section
1a states what the round does not make true, in Main's own terms, and M3 now measures the coincidence on the surface that
exists rather than on a chip that draws gross.

## What I checked against the code, not the prose

- **The two homes are where it says they are.** `nationIncome` (`src/core/economy.mjs:190-201`) subtracts every key the upkeep
  object carries; the affordable branch subtracted `gold` and `food` by name at `:401-402`. `UPKEEP` (`:79-83`) carries exactly
  those two keys, and the only other additions to the upkeep object are `buildings.upkeepOf` and `armyUpkeep`, both onto `gold`
  (`:182`, `:185`). So there is no live divergence today, and the trap the plan describes is real: a charge added the documented
  way - a third key - would be netted by the income function and not by the settlement.
- **The change is the one call it claims.** The diff replaces the three-line tail of the affordable branch with
  `nationIncome(...)` and returns `{ ok, idle, upkeep: net.upkeep, yield: net.yield, income: net.income }`. The affordability
  check and the refused branch above it are untouched, and the returned shape is the same three fields plus `ok` and `idle`.
- **The strip claim I raised is withdrawn, and correctly.** `src/ui/snapshot.mjs:167-176` draws gold net, food net only through
  the `foodIsCharged` exception, and the other six gross. Section 1a says so and says what follows: "one function owns the
  income" is true of the settlement and the card, not of the strip. The task's title is therefore broader than the round makes
  true, and the plan says the honest title rather than softening the sentence - see the note below.
- **M3's numbers are the run's.** At the tip I reproduced all three: M1 fails with `food: the settlement says 57, the income
  function says 34`; M2, the pre-T-020 shape, passes all cases, which is the measurement of the coincidence rather than a proof
  of anything; M3 with a temporary `research` row passes on the new shape and fails on the old with
  `research: the settlement says 6, the income function says 3`. Those are the numbers in the evidence file and the numbers the
  plan quotes.

## The objection, and its closure

**O-1** - the plan's M3 claimed a drawn iron delta would match the settlement's, which the drawing cannot do. Filed and closed
in the same record with the revision that answers it: section 1a withdraws the claim, M3 excludes the strip with the reason
written beside the run, and T-026 is registered on the board for the third home. Closed by me after checking the revision at
`b46e7db` and `b52c27f`, and after reproducing the run it describes.

## One thing that is the operator's to decide, not this plan's

Section 1a says the honest title for what lands here is *the settlement and the card read one home*, and leaves the choice to
the operator. That is right: renaming a task is a board change and this plan cannot make it. My view, offered and not assumed:
the title should change or the acceptance box should say which two surfaces it covers, because a task called "one function owns
the income" that leaves a third surface drawing the yield is the kind of name that gets quoted later as if it were true.

## What the code round will be held to when the board reaches REVIEW

The code is already in this candidate, so I read it: it holds. `tests/unit/economy-one-home.test.mjs` passes 2/2 at the tip,
the page regenerates byte-identically with `node demo/build.mjs` (so the embedded `demo/index.html` change is generated, not
hand-edited - that was the one place a hand edit could have hidden), and the three runs above are the evidence file's own. The
box is not ticked here: this is a plan review, and A1 belongs to the code round.

One thing I will check again then rather than now: that the evidence file in the tree at the code candidate is the same text I
read at the tip, since a plan-stage merge lands artifacts and not the branch.
