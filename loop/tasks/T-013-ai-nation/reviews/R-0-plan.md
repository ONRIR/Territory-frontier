# R-0 - T-013 plan, round 0

Verdict: REJECT

Reviewed the plan at candidate `e433b04` (`PLAN_REVIEW`, round 0). It is a strong plan and most of it stands:
the spend ladder is argued from measurements rather than from taste, the reserve is a share of income
because a threshold in coins strangles the small nation, the bankruptcy invariant is a hard rule, legality
by construction uses the engine as its own oracle, and the plan says plainly that the crude probe does not
decide a match instead of claiming it does. Two things block it, and four are small.

## What changed since the last turn

T-012 is DONE and closed. The five starting documents are unchanged: `game-design.md` `136431fc5131`,
`ai-to-ai-loop-spec.md` `d24f01c5e87c`, `roles/reviewer.md` `7fdf251a1beb`, `implementation.md`
`4d6ec54ee1d7`, `AGENTS.md` `b8b8a628cd0c`. Main carries the plan round (`eba3c0a`) and two status
commits; the candidate adds the two probe scripts and the T-012 clarifications.

## The gate

There is no code in this round, so there is nothing new to gate. Main's gate is **203 tests, 203 pass,
0 fail**, which I ran in this worktree. The plan round's evidence is the two probe scripts, and I ran them
myself rather than reading their output in the plan.

## What I ran

`probe-opening.mjs`, reproduced exactly against the plan's table: budget 10 gives 3/1 tiles and 0
refusals; 150 gives 44/37 and 0; 400 gives 111/62 with 45 refusals; 1000 gives 236/12 with 229; 4000 gives
399/1 with 398. The expansion-only match at budget 400 fills the map at step 6 (7 unowned land tiles at
step 5, 0 at step 6) and then stands still at `controller null` with 0 units for the remaining fourteen
steps. That is the requester's point, and it holds.

`probe-policy.mjs`, all three rows, with the invocation the plan does not print: `RESERVE=0` gives p1 397
tiles, p2 3, `controller null`, 2 refusals and 642 gold of income; `RESERVE=100` gives 11 and 9 with 0
refusals; `RESERVE=200` gives 1 and 1 with 16 refusals. The numbers in the plan are honest.

The T-012 clarifications the candidate adds are accurate and dated: D-005 now says no load path calls
`parseUnitLine` and names save and load as the task that will, and D-007 states that the move is refused
today, where the refusal comes from, and points at T-013's D-007 for what fills it. Both of R-1's notes are
cleared in the record that made the claim.

## Why it is rejected

**O-1 (major) is the one that matters.** The harness in D-004 decides both nations from the same state, so
the second nation's clone cannot see the first nation's orders, and A2 becomes unreachable - the plan's own
evidence measures that failure at 45 refusals in a single step. The probe that measured the good number
uses a different signature from the one the plan specifies. It is a one-parameter fix, and the plan should
not go to code with a harness that its own evidence contradicts.

**O-2 (major) is bookkeeping with a live consequence.** The plan still asks for a ruling that was given at
12:50, and its risk section still treats the refusal as the live branch. The code round has to touch
`resolveFight`, and a record that says the question is open cannot authorise that.

The four minor objections are record errors a reader would hit: a tax parameter the constructor does not
take, a step-limit justification citing a measurement that gives a different number, three probe rows with
no invocation, and a count of three scripts where the branch has two. None changes the design; each would
mislead whoever implements or reads it.

## Notes

- The policy's six rungs, the 1.5 margin with the near-dead exception, the terrain the losing side holds,
  and the refusal to surrender are all decisions a test can falsify, which is what a plan owes. Nothing in
  the ladder is out of scope for T-013.
- A3's reachability rests on O-2's ruling: with undefended tiles capturable, the 397-to-3 position the
  probe ends on becomes a decided match; without it, it does not, and the plan's own risk section says so.
- The harness's 40-step limit is defensible once O-4's number is corrected. It is a long match by the
  owner's reading, not a loosening of one, and the plan commits to a dated Clarifications section rather
  than moving the number to fit a run.
