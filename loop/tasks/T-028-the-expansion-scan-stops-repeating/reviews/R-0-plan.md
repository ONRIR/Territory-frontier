# R-0 - T-028 plan review, round 1

Verdict: REJECT

Two objections, one blocking. The plan's diagnosis is right and its risk analysis is the best part of it; the rejection is
about a path the round cannot commit and one evidence line that contradicts the plan's own design.

## What I checked, against the tree and not against the plan's own summary

- The five sites are where the plan says they are. `src/core/ai.mjs:269-295` is the `for (;;)` rung, `tilesInOrder` at
  `:272`, the per-tile `ownerOf` and `neighbors` filter at `:274-279`, `expansionCost` called at `:280` and again for the
  chosen tile at `:290`; `src/core/expansion.mjs:14-27` with `ownedTiles` at `:18` and the `Math.min(...spread)` at `:21`;
  `src/core/ownership.mjs:33-35` with the `version` counter at `:14`; `gapTo` at `ai.mjs:128` and `enemies` at `:207`.
- Section 1a is correct and is the reason this review can be short: `tieBreak` at `ai.mjs:212` is
  `tied[Math.floor(rng() * tied.length)]`, so the number of ties and their order decide the draw. A frontier in insertion
  order would be a different match, not a different but equivalent answer.
- D-002's reason is real, not decorative: `tests/unit/economy-one-home.test.mjs:58` calls
  `state.ownership.ownedTiles(P1).sort(...)`, in place, so a shared array returned from `ownedTiles` would be mutated by a
  test that has nothing to do with this task.
- D-001's answer to 1a is the right one: re-sort into `tilesInOrder` order whenever the frontier changes, and do not
  iterate a `Set` in insertion order. D-005's rung-entry build is the correct place, for the reason it gives (rung 2 can
  claim an empty enemy tile). D-003's memo cannot be staler than the closure it replaces, and the plan says so instead of
  claiming the case cannot happen.
- The golden's capture rule is right: the pre-change build produces the fixture, so the golden is not the build under test
  grading itself. That is the standard this loop has held every task to since T-020c.

## The two objections

- **O-1, blocking: the A1 golden is planned at a path the Architect cannot commit.** Section 2 puts it at
  `tests/fixtures/decide-golden-t028.json`; that path is outside the architect write scope, and I confirmed it with the
  loop's own `scopeViolations` rather than by reading the list. Two allowed paths are named in the objection.
- **O-2, minor: section 3's A2 evidence contradicts section 2's fallback.** The plan promises a grep showing
  `expansionCost` no longer calls `ownedTiles` while D-002 keeps that call as the stub-ownership fallback. The criterion
  does not ask for the stronger claim, and the fix is to state the evidence it does ask for.

## Notes, not objections

- A3's target is a 60% cut, and the profile gives the scan 66.2% of the call, so the target sits close to the ceiling the
  task can reach. The round should read the floor (a 30% cut at 4,000 cells) as the gate and report a miss of the target
  as a number, not as a failure. That reading is already what section 3's own wording supports.
- The 16,000-cell replay is the one new test that is not free; A6 already promises the gate's wall clock, and the round
  should give it even if it is unremarkable.

## Evidence trail for the objections

Both objection files carry their own Reason, Evidence and Proposed fix, and O-1's evidence is a run of
`loop/lib/scope-attribution.mjs`'s `scopeViolations` with the architect's config, whose output names the refused path and
the two allowed alternatives.
