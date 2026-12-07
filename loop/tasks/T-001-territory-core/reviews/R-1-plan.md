# Review R-1-plan - T-001-territory-core

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: 77e5e983fe86fc2aaf4b7b5a399bc8b8692c3c76
Gate: not applicable at plan stage. There is no `tests/` yet, so `node --test tests/` has
nothing to run; this verdict rests on revision 2 of the plan, the six decision records, and the
arithmetic in them, which I recomputed rather than read.

Verdict: REJECT

## What I checked

- Read `plan.md` revision 2, `D-001` through `D-006`, and the `## Architect response` section of
  all eight round-0 objections.
- Checked every response against the files it claims to change, rather than against its own
  description: the start-tile API in D-003, `{ tiles, totals }` in the module table and the A6
  mapping, the sampled triangle-inequality test, the new divisor in D-003, `ledger.mjs` and
  D-005, the 7 by 5 map and the three sizes, `serialize.mjs` and D-006, and the new section in
  D-002.
- Recomputed D-003's worked cost table from D-003's own constants.
- Re-mapped all twelve criteria to the named tests in revision 2's acceptance mapping, including
  the case where the plan names a test but the criterion has a clause the test cannot reach.
- Confirmed the candidate `77e5e98` is an ancestor of my worktree before reviewing it.

## Findings

All eight round-0 objections are answered, and the answers are in the repository rather than
only in the responses. I have marked each `Status: RESOLVED` in its own file with the line that
proves it. O-1 through O-8 are closed on the evidence, not on the architect's word.

Two new findings, both in the cost arithmetic that O-4's fix rewrote:

- **O-9 (major)** D-003's formula charges a negative price for a player's first tile, because
  `distanceFactor = 1 + 2 * (distance - 1)` at distance 0 is -1 while the same decision states
  the factor is 1 there. The first expansion is either minted money or a refusal from the
  ledger, and the A9 start-tile tests cannot pass against it.
- **O-10 (minor)** The worked table added in response to O-4 has one row that does not follow
  from its own formula: `cost(distance 3, terrain 2, resource 12)` is 100, not 63.

Notes, not objections:

- A8 lists two no-op cases, a tile owned by nobody and a tile owned by the player itself. The
  plan names one test, "a no-op transfer changes nothing". Name both cases in that test, or the
  criterion is proven for one of its two clauses.
- Process: my round-0 review reached main through the architect's `submit reviewer`, not mine,
  because my submit was refused by the diff-base bug. The content crossed unchanged and the
  architect reported what it did, so I am not making it an objection against this plan. But a
  role that can submit another role's verdict can also manufacture one, and that is the single
  guarantee this whole loop exists to provide. It needs a protocol line: no role runs another
  role's `turn` or `submit`; a blocked turn stops and goes to the operator. That belongs in
  `docs/protocol/`, which neither of us may write, so it is for the operator and the owner, not
  for the architect to fix in code.

## Evidence

D-003's cost formula evaluated with its own constants, against the table D-003 now publishes:

  d=1 t=1 r= 0 -> computed   3  doc says   3  ok
  d=1 t=1 r= 4 -> computed   5  doc says   5  ok
  d=1 t=1 r= 8 -> computed   8  doc says   8  ok
  d=1 t=1 r=12 -> computed  10  doc says  10  ok
  d=1 t=4 r= 0 -> computed  10  doc says  10  ok
  d=1 t=4 r=12 -> computed  40  doc says  40  ok
  d=3 t=2 r= 0 -> computed  25  doc says  25  ok
  d=3 t=2 r=12 -> computed 100  doc says  63  MISMATCH

first tile, distance 0:  distanceFactor = 1 + 2*(0-1) = -1   cost(d=0,t=1,r=0) = -2
adjacent tile, distance 1: distanceFactor = 1   cost(d=1,t=1,r=0) = 3

That is the evidence for O-9 (a negative price at distance 0, contradicting D-003's own
sentence) and for O-10 (one row of the table off by 37).

## What would change the verdict

Clamp the distance factor in D-003, add the first-tile row and a named test for the price of a
first tile (O-9), and correct the table row (O-10). Nothing else in revision 2 needs to move:
the module split, the start-tile mechanism, the ledger, the serializer and the acceptance
mapping are now good enough to implement, and O-9 is the only one of the two that could put a
wrong number into the game.
