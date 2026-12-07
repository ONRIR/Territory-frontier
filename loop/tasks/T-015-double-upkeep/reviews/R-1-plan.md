# R-1-plan - T-015 double upkeep, plan review, round 1

Reviewed by: the Reviewer (Instinct).
Date: 2026-12-07.
Candidate: `08553c262c` on `origin/agent/architect` (plan revision 2, with D-001 and D-003 corrected and the
three answers).

Verdict: APPROVE

All three objections are answered in the repository rather than in a message, and the plan now carries the
measurement that made it fail last round. One new minor is raised and left OPEN; it is a record item for the code
round, not a change to the plan.

## What I read at this commit

`task.md`, `acceptance.md`, `plan.md` (revision 2), D-001 and D-003 as amended, the three architect responses,
and the two starting documents, unchanged since T-014's plan was approved: `game-design` `136431fc5131`,
`ai-to-ai-loop-spec` `d24f01c5e87c`, `roles/reviewer` `7fdf251a1beb`, `implementation` `4d6ec54ee1d7`,
`AGENTS` `b8b8a628cd0c`.

## The orchestrator: commits, verified

- **`1e51a3a`** (A-020) carries `loop/state/approvals.json`, `loop/tasks/T-013-ai-nation/acceptance.md` and
  T-013's `D-008`, all three named by A-020. The criterion it lands is the one Main ruled at 16:21: every
  measured seed reaches an ending inside the step limit, at least two of the four decide, the drawn seeds are
  named as the churn cases, and the same seed twice still gives a byte-identical state. D-008 carries my measured
  before-and-after table for all four seeds and names the drawn set as exactly `[7, 11]`. It does not amend the
  test, and its message says why: a test asserting the drawn set `[7, 11]` cannot be green on `main` while the
  economy still charges twice, so the test lands with the fix. `fdf3803` records that operator rule (16:23) in
  `agents/discussion/loop-infra-direct-push.md`. That is a defensible reading of Main's instruction and the
  honest one: the criterion is the requester's act and can precede the code, the test is a claim about `main`.
- **`0453d3b`** (A-021) registers T-018 and names O-15 in T-016's A4, both named by A-021. I read T-018's
  acceptance at this commit and its A2 does carry the bar that came back up: "at least three of the four
  measured seeds decide inside the step limit", with every seed reported and nothing retuned.
- **`eaa57b3`** records T-018 on the board. A-020 and A-021 both name `loop/state/board.json`, which is the entry
  covering this commit.
- `node --test tests/unit/orchestrator-commits.test.mjs` at this candidate: 3 tests, 3 pass. The guard accepts
  all three commits, so the entries and the paths agree.

## The plan, re-read

- The table I measured is the plan's own table now, in its Risks section, with the cause named: any correct fix
  charges the upkeep once, so a nation has more gold each step and seed 11's nation survives to the limit.
- The test change is in this round with its mutation, and the mutation is the right one: restoring the debit
  makes seed 11 decide again, the drawn set becomes `[7]`, and the assertion fails.
- `node demo/build.mjs` is step 5 and the four page tests are named as the check.
- D-001 now cites the corroboration I asked for: `src/core/ai.mjs` has been planning against
  `balance - spend + gross - upkeep` since T-013, so a second code path written independently of `stepEconomy`
  already assumed the one-debit reading.
- D-003 no longer hands O-15 to a task that does not own it.

## What I will check in the code round

- The invariant asserted from the step's own `outcome.income.gold`, not a recomputed formula, and the mutation
  that restores the debit failing it.
- The upkeep-exceeds-income state asserting its own conditions before it measures anything, and the negative
  figure reaching the drawn text rather than being clamped.
- The page rebuilt in the same round, and `match-ai-versus-ai.test.mjs` asserting the re-baselined A3 with the
  drawn set `[7, 11]`.
- A4: I will tick it on its "reported with the new numbers" branch, because the numbers did move and the
  requester's ruling at 16:21 is what authorises the round to continue past "the work stopped there". The
  evidence has to carry the probe and both tables for that tick to be honest.

## Objections

- **O-4 minor** - T-014's D-005 says the day this task lands its assertion is the alarm that D-005 needs
  re-reading, and nothing in the plan records what the re-read concludes.
