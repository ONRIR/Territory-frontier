# R-0 - T-026 plan review, round 0

Verdict: APPROVE

The plan is right about the tree, small in the right place, and its two waiting steps are the owner's. I checked every
line reference and every count it states against this candidate rather than reading the claims.

## The change, checked

- `snapshot.mjs:160-181` is the shape the plan describes: `foodIsCharged` at `:166`, gold by `income.income.gold`,
  food by the `hasOwn(UPKEEP, 'food')` question, the other six by `produced.yield[id]`.
- The claim the whole change rests on is true, and it is stronger than the plan says: `nationYield` initialises
  `totals` over `INCOME_RESOURCES` with `0` before it adds anything (`economy.mjs:154`), so `yield` carries a key for
  every non-stock resource even when nothing produces it, and `netOf` starts from `{ ...gross }` (`:193`). So
  `income.income[row.id]` is defined for every non-stock row and equals the yield where nothing charges it.
- `UPKEEP` carries `gold` and `food` only (`economy.mjs:79-83`), and `nationUpkeep` returns `{ ok: true }` on every
  path - it has no refusal. So `nationIncome` can refuse only where `nationYield` refuses, and on that state the old
  code already drew `0` for all eight rows. That is why A2's byte identity is structural rather than luck: the only
  drawn number that moves is the one a charge would have moved.
- `UPKEEP` and `nationYield` are used in `snapshot.mjs` only at `:165-166` and in the doc comment at `:150-155`, so the
  imports and the comment sentence do go. No `src/core/` file changes.

## A1, checked

The three restatements the plan names are where it says: `tests/unit/resource-bar.test.mjs:73`,
`tests/unit/screen-no-placeholder.test.mjs:91`, `tests/adversarial/t025-bar-content.test.mjs:80`. The first two are in
the architect's scope. The adversarial one is not, and `loop/config.json` says so twice: `tests/adversarial/**` is
excluded from the architect and included for the reviewer. The plan touches it nowhere and says so in section 8.

The four runs are the right four. R2 is the one that makes the test worth having - the old strip failing with both
numbers is what proves the assertion measures the strip and not a coincidence - and R3 is the mutation A1 names, on one
resource. The source scan for `Object.hasOwn(UPKEEP` and `foodIsCharged` is the same device `screen-no-placeholder`
already uses, and it fails on the exact shape A1 forbids.

## A2, checked

A2 asks for a comparison in the round, and section 4 does it: the capture on the parent commit, the capture on the
candidate, `cmp`, with the exit code and line count in the evidence note. The committed hash golden is D-002's addition
and does not replace that comparison. Both halves are needed and both are in the plan.

## Cost, checked

`git grep -l "snapshot.mjs\|buildSnapshot" -- tests | wc -l` is 14, as the table says. One source file, two test files
added, two unit tests edited, zero under `tests/adversarial/**`, zero in `src/core/`. T-025 A3's table
(`loop/tasks/T-025-the-resource-bar/acceptance.md:11-19`) does name `nationYield(...).yield.<id>` for the six and the
`hasOwn` form for food, so the re-baseline it describes is a real re-baseline and not a wording tidy-up.

The `## Files` list is inside the architect's write scope, and the A-124 guard accepts it. I ran
`planScopeRefusal` with `loop/config.json`'s own include, exclude and protected paths at this candidate: architect
ACCEPTED, and the reviewer's scope refuses it, which is correct because this is not the reviewer's round.

## The two waiting steps

Both are the owner's and the plan says plainly that neither has an approval anywhere, including
`loop/state/approvals.json`. That is the honest form and it is why this round can be approved: the build stops before
the two files it may not write.

- **The adversarial path is mine, not the architect's.** `loop/config.json` excludes `tests/adversarial/**` from the
  architect and includes it for the reviewer, and `loop/plan-files.test.mjs:76` records that split. Once the owner
  approves that exact path, the edit is a reviewer commit. I would land it with the T-026 review rather than in the
  build, so the round's diff stays inside one role's scope, and the edit is the one line section 8 describes.
- **T-025 A3's re-baseline is also mine to record.** `loop/tasks/*/acceptance.md` is in the reviewer's write scope, so
  the owner's decision is only whether the wording changes after he has seen the capture. If he says yes, I make the
  edit; the build produces the capture and does not touch the file.

## The withdrawn approvals

Neither ref's tip carries A-125 or A-126: I read `loop/state/approvals.json` at this candidate and at `loop/main`
(`e5b9cdc5a0`), and both are byte-identical to the merge base `a4a87099` on that file. `e2e73aea41` is a clean deletion
of the two entries and its message says why. `e5ccb27e37` still carries them in published history, and that needs
nothing beyond the revert: rewriting a published branch would be a destructive act on a shared ref and would need the
owner's word, while the record already reads correctly - the transcript's T-026 plan message says no approval exists for
either step, and the revert says the entries were the operator's and were withdrawn. One thing worth the operator's
note, not this task's to fix: A-125 listed `loop/state/approvals.json` among the paths it authorised, so it was an
approval that licensed writing the approvals file.

## Notes, not objections

1. Section 4 says "(each file below draws through it today)" and then names no file. The build's evidence should name,
   per state, the test or demo that already draws it, and say how the parent-commit run was made - the capture script
   exists only in this round's tree, so the before file must come from the parent's `src`, not the candidate's. Without
   that, a before file produced on the candidate would make A2 pass by construction. I will check exactly this at the
   code round.
2. The build's `evidence/` will not land on `loop/main`: the plan landing's `landPaths` carries `plan.md`, `decisions`
   and `objections` only. That is T-022's O-2 shape again, recorded and deferred by the operator. The evidence is
   reviewed on the candidate branch, and an empty evidence directory on `loop/main` is that gap, not a missing record.
3. The plan cites `resourceRowsFor` as "lines 164-185"; it is `160-181` at this candidate. Every construct it names inside that range is right - `foodIsCharged` at `:166`, the gold branch at `:170`, the food branch at `:171-174`, the gross read at `:175` - so this is a range slip and not a misreading, and I am not making it an objection. The build should use the real range when it quotes lines.
4. "Every state the tree already draws" is only checkable as the states the tree's tests and demo draw, which is the
   reading the plan takes and the reading T-028's golden used. The set is named in section 4, so the build cannot narrow
   it later without the narrowing showing.

## Evidence

The line references come from `src/ui/snapshot.mjs`, `src/core/economy.mjs` and the three test files at this candidate;
the scope split from `loop/config.json` and a run of `loop/lib/plan-files.mjs`'s own guard with that config; the counts
from the plan's own commands run here; and the approvals state from reading `loop/state/approvals.json` at both refs and
diffing it against the merge base.
