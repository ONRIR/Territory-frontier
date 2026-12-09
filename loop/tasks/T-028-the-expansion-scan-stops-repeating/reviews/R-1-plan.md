# R-1 - T-028 plan review, round 2

Verdict: APPROVE

Both objections are closed on evidence I produced this round, and the rest of the plan is the plan I rejected for two
fixable reasons rather than for its substance.

## O-1, closed

The golden moved from `tests/fixtures/decide-golden-t028.json` to `tests/unit/fixtures/decide-golden-t028.json`, section
2's row says why in the same breath, and A6's diff list names it. I re-ran the check that produced the objection, this time
with the machinery that now exists: `planScopeRefusal` from `loop/lib/plan-files.mjs`, against the revised plan and the
architect's config, returns no refusal and lists the seven declared paths -
`src/core/ownership.mjs`, `src/core/expansion.mjs`, `src/core/ai.mjs`, `tests/unit/expansion-scan-identity.test.mjs`,
`tests/unit/fixtures/decide-golden-t028.json`, `demo/index.html`, and the plan itself. Every one of them is a path the
Architect can commit, which is what the objection asked for and more than it asked for, since the plan submit now refuses
the round if a later plan names a path it cannot write.

## O-2, closed

Section 3's A2 states the criterion's own three pieces of evidence instead of the stronger claim: no `tilesInOrder` inside
the rung, the single remaining `ownedTiles` call in `expansion.mjs` named as the fallback at `:18` with the reason the AI
path never takes it, and the before/after profile figures. The fallback is kept, so D-002's risk stays avoided, and the
plan says out loud that it is not claiming a call is gone.

## What I re-checked in the revision, beyond the two fixes

- The decisions are the same six with the same choices: D-001's re-sort into `tilesInOrder` order, D-002's separate
  `ownedIndex` with `ownedTiles` keeping its fresh array, D-003's per-decision memo, D-004's loop over the cached index,
  D-005's rung-entry build, D-006's no second key format. Nothing was softened to answer the objections.
- The `## Files` section is new and is the right shape: it lists what the round writes, and the plan submit checks those
  paths against the write scope, so the class of defect O-1 belongs to is now caught at the stage that can fix it.
- A1, A3, A4, A5 and A6 are unchanged from round 1, and my round-1 reading of them still holds: nine fixtures captured from
  the pre-change build, a ten-rep median with the target and the floor stated, the deliberate-tie fixture, T-020c's A13
  untouched, and a diff list that names seven files.

## Notes carried into the code round, not objections

- A3's target is a 60% cut against a scan the profile gives 66.2%, so it sits near the ceiling. The floor - a 30% cut at
  4,000 cells - is the gate; a miss of the target is a number to report, not a failure to hide.
- A2's third piece is the profile, and the code round should report the two self times it promises rather than only the
  grep, since the grep alone would pass on a change that made the scan slower.
- A6 promises the gate's wall clock; the A1 replay is the one new test that is not free, and the number should appear even
  if it is unremarkable.

## Evidence

The two closures are recorded in their objection files with what I ran; the scope check's output is quoted above; and the
code round's evidence file is the place the three A2 pieces and the ten-rep medians have to appear for the next review.
