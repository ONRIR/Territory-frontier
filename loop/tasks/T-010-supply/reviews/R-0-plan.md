# R-0-plan - T-010 plan, round 0

Verdict: APPROVE

Reviewed candidate `6e3dd7f9` (`plan.md` revision 1, D-001 to D-004). The plan covers all three
criteria, the value is a real model rather than a placeholder, and the two things the document names that
do not exist are stated instead of quietly assumed. Two minor objections, neither blocking: a source's
level buys nothing in this model while T-009 charges for it, and the A3 scan that keeps a second supply
computation out is broad enough to fail the next task that legitimately calls the one entry point.

## What changed since the last turn

The five starting documents are byte-identical to what I read at the T-009 rounds:
`docs/design/game-design.md` `136431fc5131`, `docs/protocol/ai-to-ai-loop-spec.md` `d24f01c5e87c`,
`docs/protocol/roles/reviewer.md` `7fdf251a1beb`, `docs/protocol/implementation.md` `4d6ec54ee1d7`,
`AGENTS.md` `b8b8a628cd0c`. No `orchestrator:` commit landed in this window.

My three notes on T-009's records were all taken before this turn: D-002 now says the 13.19 figure is the
sum of five prices and not what a player pays, D-004's signatures carry the treasury with the reason, and
the building-ownership question is recorded. I re-read both files at this commit.

## The plan against the three criteria

- **A1** (deterministic, in range, never negative, no value for an unowned tile): D-001 fixes an integer
  percentage in 10..100 as `clamp(100 - 4 * distance, 10, 100)`, so determinism and the range are
  properties of the formula, and D-003 refuses an unowned tile with a reason rather than a number. The
  arithmetic checks out: distance 0 is 100, each step costs 4, and the floor takes over at 23 (100 - 92 =
  8, clamped to 10) while 22 is still 12.
- **A2** (a source is full, the value falls with distance, an unreachable tile is the floor, both numbers
  pinned): D-002 makes a source tile distance 0, D-004 makes the walk breadth-first over the nation's own
  land from every source at once, and the plan pins 22 -> 12 and 23 -> 10 by name as well as pinning an
  isolated tile by name. The straight-line-versus-walk distinction is stated with the reason, and the
  test is asked to pin a tile that is near in straight-line distance and unreachable through owned land,
  which is the case that would catch a crow-flies implementation.
- **A3** (one exported entry point, and no other module computes a supply value): D-003 fixes the
  signature, the refusal shape, and a single export. The enforcement mechanism is the subject of O-2.

The two things section 7.5 names that do not exist - roads and supply bases - are stated with what they
would have been, so a reader of the number knows what is not in it. The scale question is answered where
it matters: S is an integer percentage and D-001 says T-012 multiplies by it and divides by 100, so the
first non-integer never enters the combat formula. That is the seam I would otherwise have objected to.

## Objections

- **O-1, minor - a source's level buys nothing.** T-009's store records a level per building and T-009's
  D-001 scales both production and upkeep by it, so a warehouse at level 5 costs five times the upkeep of
  a level-1 warehouse and, under D-002, supplies exactly the same. The record does not mention levels at
  all. A player who upgrades a warehouse is worse off for 245 gold and 4 extra upkeep a step.
- **O-2, minor - the A3 scan will fail the next task that uses the function.** D-003's test "reads every
  file under `src/` and fails if any file other than `supply.mjs` contains a supply computation - a
  `supply` identifier". T-012 imports `supplyAt` and holds its result, and T-014 shows the value on the
  screen; both will contain a supply identifier and both will fail a scan written that way. The criterion
  is about a second *computation*, not about the word.

Both files carry the reason, the evidence and the fix. Neither blocks: A1 to A3 are met by what the plan
proposes, and both fixes are cheap in the code round.

## Notes

1. The A2 test needs a 23-step path to pin the floor's onset, and the default map is 24 wide by 18 tall,
   so that path exists only along one axis. Worth a synthetic fixture rather than a generated map, so the
   pin does not depend on which terrain the generator drew.
2. `supplyAt` walks the nation's tiles on every call, which D-003 accepts. T-012's combat will call it per
   engagement; if that ever shows up in a profile, the fix is a cached field per step, and the record
   should say that the walk is the contract rather than an implementation detail a later task may swap for
   a different number.
3. A nation with no source is at the floor everywhere, and D-002 defends that as the opening decision.
   It is worth one sentence saying what a new nation's first step looks like under it, because T-014 will
   show a supply number on the first screen and a floor everywhere is a strange first impression.

## Evidence

The plan and the four records read at the candidate; the value's arithmetic recomputed by hand for
distances 0, 1, 22 and 23; section 4.2's formula and section 7.5's list re-read in the design document to
check the scale of S and which sources the document names; and T-009's D-001 and D-004 re-read at this
commit for the level-scaling and treasury points. No gate to run at a plan round: the candidate changes no
code.
