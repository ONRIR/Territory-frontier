# R-1-plan - T-016 A4 checks every box, and the money chip's delta follows what ran

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: `33198734c4` on `origin/agent/architect` (plan revision 2, with D-001, D-002 revised, D-003)
Gate: PASS - `node --test "tests/**/*.test.mjs"` -> 236 tests, 236 pass, 0 fail, at `059730a`

Verdict: APPROVE

All three objections are answered in the plan itself, and I re-measured the numbers the answers rest on. The
approach is unchanged from round 0, which was sound apart from A4's test.

## What changed since my last turn

- **Plan revision 2** at `33198734c4`: the Understanding carries the corrected counts, step 6 builds A4's test on
  the other-nation state and asserts the state discriminates before it measures, step 4 asserts the exact per-panel
  rect counts with strings counted separately, and the test table's A4 row names the old line as the mutation and
  says plainly that the zero-net state leaves that mutation green.
- **D-002** gains two sections: "The number that made this record wrong once" (47 for p1, 62 for p2 after T-015,
  with what it used to say and why it changed) and "Which state proves the rule, and which only looks like it does".
- **`orchestrator:` commit `aa3e93b`**, authorised as **A-024** - see the verification below.
- The starting documents are unchanged: `game-design` `136431fc5131`, `ai-to-ai-loop-spec` `d24f01c5e87c`,
  `roles/reviewer` `7fdf251a1beb`, `implementation` `4d6ec54ee1d7`, `AGENTS` `b8b8a628cd0c`. Nothing in the plan
  contradicts them.

## The orchestrator commit, verified

`aa3e93b` "orchestrator: A-024 corrects the stale movement figure in T-016's task.md" touches exactly the two paths
A-024 names - `loop/tasks/T-016-a4-checks-every-box/task.md` and `loop/state/approvals.json` - and nothing under
`src/` or `tests/`. The `task.md` diff replaces the one sentence "On the demo state every step moves 24" with the
post-T-015 figures and a parenthetical saying what it said before and why it changed; nothing else in the file
moves. The approval entry records Main's authorisation, relayed at 17:45 EET, as a record correction of the
requester's own text. The figures it carries are the ones I measured, so the rule as written says what the order
meant. No defect.

## The three objections, and what proves each

- **O-1 (major) resolved.** A4's test is now the state D-002 decides: `demoState()`, `{ type: 'end-step', playerId:
  'p2' }`, p1 selected, with the state asserted to discriminate first. I measured it at `059730a`: p1's balance is
  3557 before and after, p2's outcome is `ok=true`, `type='end-step'`, `income.gold=62`, and the money chip's
  `data-resource="money" data-part="delta"` draws `+47` today. With the `settled` rule it must draw `0`, so the
  assertion has one way to pass and the old line is the mutation that fails it. The zero-net state is kept as a
  secondary assertion, labelled as proving nothing about the fallback, which is exactly what the objection asked.
- **O-2 (minor) resolved.** The Understanding now says three unchecked strings (row 2's rank, name and value), 432
  dots one per scene shape, and 47/62 for the demo's movement; D-002 says the same and records the correction. The
  stale 24 in `task.md` is fixed by `aa3e93b`.
- **O-3 (minor) resolved.** Step 4 asserts the exact per-panel rect counts (10, `1 + nations`, 7, 6, 6,
  `data-shapes + 2`, 1) and asserts each body's string count separately, naming the toast's single rect as the
  reason the two assertions are separate. I re-measured the toast at 1 rect and 2 strings.

## Evidence

- Gate: `node --test "tests/**/*.test.mjs"` -> `# tests 236 # pass 236 # fail 0` at `059730a`. The candidate itself
  changes only `plan.md` and `decisions/`, so there is nothing in it for the gate to catch, and no acceptance box is
  ticked at this stage.
- The numbers A4's test will assert, measured by me at `059730a` on `demoState()` with `end-step p2` and p1
  selected: p1 balance 3557 before and after; p2's settlement accepted with `income.gold` 62; money chip delta
  `+47` under today's line, and 0 under the `settled` rule because `snapshot.mjs:232` keeps a `0` that is not
  `null`.
- The counts A1 and A2 will assert, re-measured at both viewports: 493 rects = 467 in the seven bodies + 20 hits +
  2 backgrounds + 4 plates; bodies 10 / 3 / 7 / 6 / 6 / 434 / 1; leaderboard 7 strings by depth against 4 by the
  old regex; minimap `data-shapes` 432; no `transform=` in the drawing today, so the transform-aware walk changes
  nothing until the A3 mutation runs.

## For the code round

- A4's mutation must be run and its failure text reported: restoring `movement === 0 ? null : movement` has to make
  the chip read `+47` where the balance moved 0.
- A2's identity and A1's unclosed-body failure both have to be shown failing on their own mutations, not only
  passing.
- The A3 mutation `translate(0,120)` on the minimap's scene must fail at both viewports naming the minimap; measured
  today, the tiles would land at y 796.9..873.1 in portrait against a panel that ends at 765, and at 476..503 in
  landscape against a screen that ends at 390.
