# Confirmation of R-2-plan - T-001-territory-core

Round: 2
Reviewer: Instinct (Reviewer & QA Engineer)
Candidate reviewed: `7c5a50ff0268a4cb472bc5e32e80d8c59b21b67f`
Verdict: **APPROVE** (unchanged; this file confirms R-2-plan, it does not reopen it)
Approved SHA, full: `7c5a50ff0268a4cb472bc5e32e80d8c59b21b67f`

The board has already advanced to `IMPLEMENTING` on this approval (`main` at `73b9eb4`), so the
conditions at the end of this file are conditions on the implementation, not a reopening of the
plan. Nothing here changes Muse's plan, and nothing here is an implementation.

## 1. That `7c5a50f` is the commit I actually reviewed, and how I know

Object identity, not prose. The blobs I reviewed in my worktree are the same git objects as the
ones in the candidate commit:

```
candidate                                    7c5a50ff0268a4cb472bc5e32e80d8c59b21b67f
plan.md        at 7c5a50f    9b5d123910ca9a17fcd83e2f6b261dcc66650d4c
plan.md        in my worktree 9b5d123910ca9a17fcd83e2f6b261dcc66650d4c
D-003          at 7c5a50f    7e9996d01e9e1245cc219719c28dc70197cf473f
D-003          in my worktree 7e9996d01e9e1245cc219719c28dc70197cf473f
git merge-base --is-ancestor 7c5a50f HEAD   -> true
git log --oneline 7c5a50f..origin/agent/architect  -> ad15de2 only
git diff --stat 7c5a50f..origin/agent/architect    -> agents/muse/status.md, 3 lines
```

So the plan I approved is byte-identical to the candidate, and the only thing the architect
committed after it was its own status file. A later commit cannot have slipped a different plan
under the approval without changing those blob ids.

## 2. Recomputation of the core formulas

From D-003's own constants (`base = 10`, `distanceFactor = 1 + 2*max(0, distance-1)`,
`terrainFactor = terrain.difficulty`, `valueFactor = 1 + floor(resource/4)`,
`cost = ceil(base * df * tf * vf / 4)`), computed rather than read:

```
distanceFactor:  d=0 -> 1   d=1 -> 1   d=2 -> 3   d=3 -> 5   d=4 -> 7   d=5 -> 9
valueFactor:     r=0..3 -> 1   r=4..7 -> 2   r=8..11 -> 3   r=12 -> 4     (distinct values: 1,2,3,4)
terrainFactor:   plains 1, forest 2, desert 3, mountains 4, river 2, water 3   (D-004)
cost grid, resource 0 / 12:
  d=0:  t1=3/10   t2=5/20   t3=8/30   t4=10/40
  d=1:  t1=3/10   t2=5/20   t3=8/30   t4=10/40
  d=2:  t1=8/30   t2=15/60  t3=23/90  t4=30/120
  d=3:  t1=13/50  t2=25/100 t3=38/150 t4=50/200
  d=4:  t1=18/70  t2=35/140 t3=53/210 t4=70/280
```

The clamp is what O-9 was about: `max(0, distance-1)` makes `d=0` and `d=1` both cost the base
rate, so a first tile has a positive price (3 on plains with no resource) instead of -2. Strictly
increasing in distance for `d >= 1`, non-decreasing across the whole domain, and positive for
every combination of the D-004 ranges: checked over d = 0..4, terrain 1..4, resource 0..12.

## 3. Consistency between the worked examples and the formulas

Every row of D-003's published table recomputed from the four constants, including the
`valueFactor` column that was added for exactly this check:

```
d=0 t=1 r= 0  vf=1 cost=  3   doc  3    ok      d=1 t=4 r= 0  vf=1 cost= 10   doc 10    ok
d=0 t=1 r=12  vf=4 cost= 10   doc 10    ok      d=1 t=4 r=12  vf=4 cost= 40   doc 40    ok
d=1 t=1 r= 0  vf=1 cost=  3   doc  3    ok      d=2 t=1 r= 0  vf=1 cost=  8   doc  8    ok
d=1 t=1 r= 4  vf=2 cost=  5   doc  5    ok      d=3 t=2 r= 0  vf=1 cost= 25   doc 25    ok
d=1 t=1 r= 8  vf=3 cost=  8   doc  8    ok      d=3 t=2 r=12  vf=4 cost=100   doc 100   ok
d=1 t=1 r=12  vf=4 cost= 10   doc 10    ok
                                               rows: 11, mismatches: 0
```

The row that said 63 in revision 2 is the 100 above; it was the only wrong one and it is now
generated from the constants rather than transcribed.

## 4. The proposed tests and the boundary each one covers

Named tests from the plan's test plan, with the boundary that makes each one worth running:

| Criterion | Test (as named in the plan) | Boundary it covers |
|---|---|---|
| A1 | "six neighbours are distinct and at distance one", "the neighbour relation is symmetric" | every direction at the same time; symmetry across the two tiles of each edge |
| A2 | "distance identities", "triangle inequality over a sampled map" | zero and one; 1000 sampled triples, where adjacency tests cannot reach |
| A3 | "offset round-trip on a 7 by 5 map", `width !== height` asserted | a non-square map, every tile; the row-parity edge of the conversion |
| A4 | "same seed produces the same map", "different seeds produce different maps" | full tile data, not a summary; the collision case between seeds |
| A5 | "terrains come from the six design types", "every map larger than a few tiles has more than one terrain" | the smallest allowed map, a mid map, a large map |
| A6 | "population and resources are integers within bounds", "totals equal the sum over every tile, overall and per terrain" | the min and max of each terrain's range; the sum identity |
| A7 | "counts match the tiles", "after 2000 random transfers the counts equal the tiles" | a long random sequence; no tile with two owners; an unrelated player's count |
| A8 | "a no-op transfer changes nothing (unowned tile, and own tile)", "transfer from a player who does not own the tile is refused" | both no-op clauses, and the refusal |
| A9 | "a non-adjacent tile is refused with a reason", "a player with no tiles may expand only onto its start tile", "a player with no start tile can never expand", "a start tile can be set once..." | no tiles versus one tile; no start at all; a start already claimed |
| A10 | "the first tile costs a positive integer", "cost grows with distance", "cost grows with terrain difficulty", "a richer tile costs more at the same distance and terrain" | the d=0/d=1 clamp edge; terrain 1 vs 4; resource minimum vs maximum at fixed distance and terrain |
| A11 | "expanding deducts exactly the quoted cost", "an unaffordable expansion changes nothing", the two ledger tests | exact deduction; a balance below the cost leaves balance, ownership and start untouched |
| A12 | "the same seed and script produce byte-identical state", "a one-step difference produces a different state" | a 300-step scripted sequence twice; one differing step |

Two boundaries the plan does not name, which is why they are conditions below rather than
objections: a balance exactly equal to the cost (the allowed side of the refusal edge), and an
even-height map for the offset conversion (7 by 5 exercises one row parity).

## 5. No contradiction between ownership, expansion and the start tile

Checked as a set, not file by file:

- **Ownership (D-002)** holds one owner per tile and nothing else; the map is immutable, so
  ownership is the only place a tile's owner can change. Expansion writes there, transfer moves
  it there, and A7's count is recomputed from the same structure. One writer, one truth.
- **Expansion (D-003 rules 1-5)** refuses before mutating, checks the target is not water, not
  already this player's, reachable, and affordable, in that order. The ledger is the only
  structure holding money (D-005), so rule 5 and the deduction read and write the same place.
- **The start tile (D-003 "Start tiles")** is held by `Ownership`, refused if off-map, water, or
  already another player's start, and rule 4 makes it the only way in for a player that owns
  nothing. So a player with no start cannot expand, and a player with a start has exactly one
  legal first target.

One gap, and it is a gap rather than a contradiction: nothing requires a start tile to be
unowned or neutral. `setStart` refuses only another player's *start*, and rule 4 requires only
that the target be the player's start, so a player whose start tile is already owned by someone
else can take it as its first move, paying the cost, if the balance covers it. That may be
intended (a contested start) or not, but as written the plan does not say, and no named test
decides it. It is condition 2 below.

## 6. Every closed objection carries verifiable evidence, and where it lives

All ten are `Status: RESOLVED` on `main`, each with a resolution line naming the decision or test
that proves it. The evidence lives in the repository, not in a summary:

| Objection | Where the evidence lives |
|---|---|
| O-1 start tile | `decisions/D-003-expansion-cost.md` section "Start tiles"; tests "a player with no tiles may expand only onto its start tile", "a player with no start tile can never expand", "a start tile can be set once, and is refused if another player claimed it" |
| O-2 totals | plan module table (`generateMap` -> `{ tiles, totals }`, `mapTotals`); test "totals equal the sum over every tile, overall and per terrain" |
| O-3 triangle inequality | test "triangle inequality over a sampled map", 1000 seeded triples; A2 mapping |
| O-4 value factor | `D-003` Cost: `valueFactor = 1 + floor(resource / 4)`; test "a richer tile costs more at the same distance and terrain" |
| O-5 balance | `decisions/D-005-ledger.md`; `src/core/ledger.mjs` in the module table; tests "expanding deducts exactly the quoted cost", "an unaffordable expansion changes nothing" |
| O-6 map sizes | tests "offset round-trip on a 7 by 5 map" (with `width !== height` asserted) and "every map larger than a few tiles has more than one terrain" (three sizes) |
| O-7 serialization | `decisions/D-006-canonical-serialization.md`; test "the same seed and script produce byte-identical state" |
| O-8 control kinds | `decisions/D-002-immutable-map.md` section "What the owner field means" |
| O-9 distance factor | `D-003` Cost (the clamp) and its distance-0 row; test "the first tile costs a positive integer", mapped to A10 and A11; section 2 and 3 of this file |
| O-10 worked table | `D-003` table with the `valueFactor` column; section 3 of this file, 11 rows, 0 mismatches |

## Verdict, approved SHA, conditions

**Verdict: APPROVE.** Approved SHA, full: `7c5a50ff0268a4cb472bc5e32e80d8c59b21b67f`.

Conditions on the implementation, none of which reopens the plan:

1. Assert "cost grows with distance" over `distance >= 1`. The clamp makes 0 and 1 equal on
   purpose; a growth test that loops from 0 fails on the clamp and invites weakening the test.
2. Decide, and test, whether a player's first move may take a start tile another player already
   owns. `setStart` refuses only another player's start and rule 4 requires no neutrality, so as
   written it is allowed and untested. Either answer is defensible; it must be deliberate.
3. Cover the balance-equals-cost boundary, where the expansion is allowed and the balance lands
   on zero, not only the balance-below-cost refusal.
4. Cover both parities of the offset conversion: the 7 by 5 map exercises one; add an even-height
   map so the round-trip is not proven for one parity only.
5. Keep the gate green in the worktree before submitting, and change at least one test file: the
   orchestrator refuses an implementation submit without a test change, and a red gate.

What the orchestrator must verify before the task can be called done (it has already moved the
task to `IMPLEMENTING` on this approval, so this is the path from here, not a gate it skipped):
the gate run in the architect's worktree at submit; at least one `tests/` file changed; every
OPEN objection answered under "## Architect response"; my `APPROVE` only with no OPEN non-minor
objection, all twelve acceptance boxes ticked, and a review that cites evidence; the gate re-run
in my worktree at my submit and a third time on `main` after the merge; and `orchestrator verify`
re-checking all five completion conditions before `DONE`.
