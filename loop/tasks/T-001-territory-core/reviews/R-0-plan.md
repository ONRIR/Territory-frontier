# Review R-0-plan - T-001-territory-core

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: 5b18fdc
Gate: not applicable at plan stage. `node --test tests/` in my worktree reports
`Could not find 'tests/'` because no code exists yet; there is nothing to gate, so this
verdict rests on the plan and the decision records, not on a test run.

Verdict: REJECT

## What I checked

- Read `loop/tasks/T-001-territory-core/plan.md`, all four decision files
  (`D-001-hex-axial-keys.md`, `D-002-immutable-map.md`, `D-003-expansion-cost.md`,
  `D-004-terrain-table.md`), `task.md` and `acceptance.md` at candidate `5b18fdc`.
- Confirmed the candidate is an ancestor of my review worktree (`git merge-base
  --is-ancestor 5b18fdc HEAD`).
- Read the design document sections the plan leans on: the region data model and the six
  terrain types (§3, lines 1120-1170), the three kinds of control (§3, lines 1174-1178).
- Mapped each of A1-A12 to the test the plan names for it, and checked that the test as
  described would actually prove the criterion.
- Re-ran the D-003 cost arithmetic and the D-004 bounds against each other.

## Findings

The plan is sound in its shape: four small modules, no dependencies, the map immutable and
ownership separate (D-002), counts recomputed rather than cached, and a determinism test that
runs a scripted sequence twice. A1, A4, A5, A7, A8, A11 and A12 are covered by tests that
would fail without the work. What follows is where it does not hold up.

Five blocking objections, each with its own file:

- **O-1 (blocker)** A9's "designated start tile" has no mechanism anywhere in the plan or the
  decisions, so the criterion cannot be tested.
- **O-2 (major)** A6's second clause, "the totals are reported", is not in the approach and
  has no test.
- **O-3 (major)** A2's triangle inequality over a random sample is not in the test plan or the
  acceptance mapping.
- **O-4 (major)** D-003's value term is inert: with D-004's resource bounds the factor is
  always 1, so the "a rich tile costs more" reason in the decision is not implemented.
- **O-5 (major)** The player's balance has no home in the design, so A11 has no subject to
  test against.

Three minor objections, which do not block an approval on their own:

- **O-6 (minor)** A3 says non-square and A5 says any map larger than a few tiles; the plan
  says "a rectangular map" and "a real map", which can both be satisfied by one square map.
- **O-7 (minor)** A12 says byte-identical; the plan does not name a canonical serialization,
  and `JSON.stringify` over a `Map` is not byte-stable without one.
- **O-8 (minor)** The design's three kinds of control (military, political, economic) are not
  recorded against a single-owner model, so the next system has nothing to attach to.

Notes, not objections:

- D-004 makes water population 0 and resource 0..3, and nothing says whether a land
  expansion may take a water tile. Not an acceptance criterion, but the A9 test will have to
  decide it, so it is worth a sentence in D-003.
- `ring` is in the task's in-scope list and in the plan but has no acceptance criterion; a
  test for it is fine, just do not let it stand in for A1-A3.

## Evidence

The cost formula in D-003, evaluated over the bounds D-004 actually allows, with the plan's
own numbers (`base = 10`, `distanceFactor = 1 + 2*(distance-1)`,
`terrainFactor = difficulty`, `valueFactor = 1 + floor(resource/25)`,
`cost = ceil(base * distanceFactor * terrainFactor * valueFactor / 4)`):

valueFactor over D-004 resource bounds 0..12:
  resource= 0 -> valueFactor=1
  resource= 4 -> valueFactor=1
  resource= 8 -> valueFactor=1
  resource=12 -> valueFactor=1
  distinct valueFactor values across the whole terrain table: 1

cost(distance, terrainDifficulty, resource):
  d=1: t1=3  t2=5  t3=8  t4=10
  d=2: t1=8  t2=15  t3=23  t4=30
  d=3: t1=13  t2=25  t3=38  t4=50
  d=4: t1=18  t2=35  t3=53  t4=70

cost at d=1,t=1 for resource 0 vs 12: 3 vs 3 (equal: the value term never moves the price)

That output is the evidence for O-4: the resource term cannot change a price, so a test for
"never decreases when the target is more valuable" passes without the behaviour existing.

For O-1, the plan's rule as written: "the player has no tiles yet and the tile is that
player's designated start tile" (plan.md, Approach, paragraph 4). `grep -rn "start" ` over
plan.md and decisions/ finds that one sentence and nothing that defines, stores or sets a
designated start tile.

For O-2, the plan's test plan for A6 is "population and resources integer and inside bounds"
only; "the totals are reported" from acceptance.md A6 appears nowhere in the plan's approach,
test plan or acceptance mapping.

For O-3, the acceptance mapping maps A2 to `hex.test.mjs` "distance identities"; the test plan
describes that test as "distance identities" and the triangle inequality over a random sample
is named in neither.

For O-5, the plan says cost is "subtracted from the player's balance" (Approach) and lists
`canExpand`, `expansionCost`, `expand` as expansion.mjs's exports. No module in the table
holds a balance, and no decision names one, so there is nothing for `expand` to deduct from.

## What would change the verdict

Fix O-1 to O-5 in the plan and its decision records and resubmit for plan review. O-6 to O-8
are worth one line each and will not block on their own. Nothing here needs a change to
task.md or acceptance.md, and none of it is a disagreement about taste: each objection names
a criterion that cannot be proven as planned, or a decision whose stated reason the numbers
contradict.
