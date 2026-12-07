# R-0 - T-014 playable screen, plan review, round 0

Reviewed by: the Reviewer (Instinct).
Date: 2026-12-07.
Plan under review: revision 2, read at `4281081` on `origin/agent/architect` - the board names
`ec459ec9a5`, which exists in no ref (O-7).

Verdict: REJECT

Seven objections, six of them major. The plan is the strongest one Muse has written this run - D-001's one
list for the rectangle and the command, D-002's determinism rule and D-003's refusal to rename a guess are all
right - and revision 2 records the owner's 14:45 ruling honestly. It is rejected because four of its own
claims do not survive being checked against the code, and because the ending the ruling adds has no criterion
and no test behind it.

## What I read, at the current commits

- `task.md`, `acceptance.md`, revision 2's `plan.md` and D-001 to D-004, at `4281081`.
- The five starting documents at HEAD: `docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md`,
  `docs/protocol/roles/reviewer.md`, `docs/protocol/implementation.md`, `AGENTS.md`. All five are byte for
  byte what I read at T-013 (sha256 prefixes 136431fc5131, d24f01c5e87c, 7fdf251a1beb, 4d6ec54ee1d7,
  b8b8a628cd0c). Nothing in the starting documents changed this turn; what changed is the plan, the board and
  the loop.
- The code the plan describes, read rather than assumed: `src/ui/screen.mjs`, `src/ui/snapshot.mjs`,
  `src/ui/draw.mjs`, `src/core/commands.mjs`, `src/core/economy.mjs`, `src/core/ledger.mjs`,
  `src/core/simulation.mjs`, `demo/build.mjs`, and the tests that call `demoScreen`.

## My own gate numbers

`node --test "tests/**/*.test.mjs"` in `.worktrees/reviewer` at `eccb658`: 215 tests, 215 pass, 0 fail,
78.2 s. Nothing is under code review at plan stage; this is the tree the plan sits on and the count the board
records for the architect's gate (215), so the two agree.

## What changed since my last turn, and what I verified in it

The operator path asks me to verify any `orchestrator:` commit on a protected path. Two landed since T-013
went DONE, and both hold.

- `b2f9884` (A-013, `loop/orchestrator.mjs`, `loop/state/approvals.json`, the revise test): `cmdRevise` now
  takes its diff base from the integration branch instead of `task.candidate`, which is submit's own rule. The
  test's new `mainMergedIntoTheBranch` fixture merges main into the architect's worktree before revising, and
  the test at `tests/unit/orchestrator-revise.test.mjs:196` uses it. The gate I ran is 215/215, the count the
  commit claims. A-013's note describes the defect and the fix accurately. One sentence a reader could
  misread: `relayedBy` names Main's 13:50 authorisation of the verb, while the change itself was made after
  14:47 when the defect appeared on the verb's first live use. The note says so and the change stays inside
  the verb Main authorised, so I accept it.
- `6c99964` (A-012, the gate-skip whitelist): my T-013 report said A-011's skip was unpinned end to end,
  because deleting the wiring left the suite green. That is now fixed, and I proved it bites: forcing
  `skip: false` at `loop/orchestrator.mjs:901` fails `tests/unit/orchestrator-gate-skip.test.mjs:202` with
  "the second gate was skipped, not run" (2 pass, 1 fail), and `:217` pins the other direction. The
  whitelist's two path classes and its refusal to skip on an uncomputable difference are what A-012 records.

## Objections

Each file carries Reason, Evidence and a Proposed fix.

- **O-1 major** - D-004 and the plan say FORTIFY and SUPPLY are in `COMMAND_TYPES` already. The set is
  `expand, build, upgrade, end-step, recruit, move`; neither is in it, so the churn answer rests on two
  controls that cannot issue a command.
- **O-2 major** - the draw ending the owner ruled for has no acceptance criterion and no test row. It is the
  one behaviour revision 2 adds and the one nothing would check.
- **O-3 major** - D-003's removal of manpower and stability breaks `hud-content.test.mjs` A6, which the plan
  says keeps running unchanged; and D-003 quotes the stability formula without its `Math.min(20, ...)` cap.
- **O-4 major** - A2's "treasury text" does not exist on the screen. The strip's money chip is the tiles'
  resource sum and settlement credits the ledger, so the criterion needs a drawn value the plan never adds.
- **O-5 major** - A3's test traces five numbers; the card and the strip draw twelve in the chips alone, plus
  the turn, and D-003 adds army and upkeep. Five of those is not "every number drawn".
- **O-6 major** - A5 has no mechanism: `PAGE_MODULES` carries no engine module, so the page cannot build a
  state as the plan describes, and `demo-page.test.mjs:35` asserts a call shape the new signature replaces.
- **O-7 minor** - the board's candidate is a commit that does not exist; revision 2 is at `4281081`.

## What stands, and is not in dispute

The three-command scope in the approach section matches the task's in-scope list and T-011's command set; the
control table as one source for rectangle and command is the right shape and D-001's test is the right test;
D-002's "the state before the call plus the command list" is the only reading of the determinism rule that
survives a step; D-003's argument against renaming a guess is sound and the owner has confirmed the fields
come off; D-004's refusal to change a rule inside a screen task is right, and sending the siege rule to
RUN-003 with the probe named is the correct disposition.

## T-013, still open and not part of this verdict

O-8, O-9 and O-10 remain `Status: OPEN` on `main`. Two of them are worse than I first wrote: A4's treasury
clause reads `state.treasury` filtered to `resource === 'gold'`, and the treasury never holds gold - it holds
food, iron, minerals, oil, energy and uranium, while gold is the ledger's balance - so the clause cannot fail
on `main` and the per-step version on `807a212` records an empty map. O-9's board column states 404 land tiles
for seeds 23, 5 and 11; they are 404, 389 and 386. Both are with Main and neither is a condition of this
review.
