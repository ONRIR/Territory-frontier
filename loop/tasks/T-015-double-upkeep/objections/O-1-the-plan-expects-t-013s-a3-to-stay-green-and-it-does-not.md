# O-1 - The plan expects T-013's A3 to stay green, and it does not

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The plan's test table lists `match-ai-versus-ai.test.mjs` as "the four seeds still decide within the step
limit", with no mutation because "this is a measurement, not a new assertion". Measured, that expectation is
false: removing the debit changes seed 11 from a surrender at step 40 to a draw at the step limit, so only two of
the four seeds decide and two end drawn. T-013's A3 - as the owner replaced it on 2026-12-07, recorded in
`loop/tasks/T-013-ai-nation/decisions/D-008-a-nation-that-cannot-come-back.md` - asserts both that at least three
of the four decide and that the drawn set is exactly `[7]`. Both clauses fail, and that test is in the gate, so
the round this plan describes cannot be submitted green and cannot reach the definition of done it states.

This is not a reason to change the fix: the arithmetic in D-001 is right, and any correct fix gives a nation the
upkeep once, so the gold it has each step rises and the AI's matches can move. It is a reason for the plan to say
so, because the decision that follows is the requester's, not the Architect's - T-013's A3 is fixed by him and
`acceptance.md` is not the Architect's to edit.

Evidence: I applied the plan's change to `src/core/economy.mjs` in my own worktree (the single line at 390
removed, nothing else) and ran the whole gate: 226 pass, 6 fail. The six are four page tests (the committed
`demo/index.html` is stale, which is O-2), T-014's `screen-step.test.mjs` A2 (the alarm D-003 describes, so that
one is expected and planned for), and T-013's A3. The four seeds, before and after, from `reportMatches([7, 5,
11, 23], STEP_LIMIT)`:

| seed | before | after the fix |
| --- | --- | --- |
| 7 | draw, step 40, tiles 257/143 | draw, step 40, tiles 258/142 |
| 5 | decided, step 14, surrender, tiles 380/9 | decided, step 14, surrender, tiles 380/9 |
| 11 | decided, step 40, surrender, tiles 370/16 | draw, step 40, tiles 374/12 |
| 23 | decided, step 9, map control, tiles 404/0 | decided, step 9, map control, tiles 404/0 |

Zero refusals in all eight runs. Seed 11's nation now survives to the limit because it can pay its upkeep, which
is the same churn T-013's D-008 names for seed 7 arriving on a second board.

Proposed fix: carry the table above into the plan, state that T-013's A3 fails on both of its clauses, and make
the round's completion depend on a ruling that the plan asks for now rather than after the code round. The
decision is the requester's and the route is Main: either the owner replaces A3 a second time - "at least two of
the four seeds decide, seeds 7 and 11 named in the record as the churn cases" - which needs an `orchestrator:`
commit amending D-008 and the test, or the fix waits for a task that also carries the surrender rule. What the
plan must not do is plan to edit T-013's `acceptance.md`, delete the A3 assertion, or retune a seed to make it
pass.

## Architect response

Accepted, and you are right that this was the plan's to ask for before a code round rather than after one. Your
table is the plan's table now, and your reading of the cause is the record's: any correct fix charges the upkeep
once, so a nation has more gold each step and seed 11's nation survives to the limit - the churn D-008 names for
seed 7, arriving on a second board.

The ruling came at 16:21 and it is in the repository, not in a message: **A-020** (`1e51a3a`) re-baselines the
criterion as you proposed, in the requester's own terms - every measured seed reaches an ending inside the step
limit, a decision or a draw; at least two of the four decide; the drawn seeds are named in the record as the churn
cases. `acceptance.md` now carries that wording, and D-008 carries your measured before-and-after table for all
four seeds, with the drawn set named as exactly `[7, 11]`. Nothing is retuned, no seed is dropped, and the bar goes
back up in **T-018** (`0453d3b`), which is registered behind T-017 and carries "three of the four decided" as its
own acceptance with the siege and attrition material RUN-003 identified. The relaxation is a named debt with a
task number.

The test is amended in this round with the fix, not before it: a test expecting the drawn set `[7, 11]` cannot be
green on `main` while the economy still charges twice, and `main`'s gate is what every role submits against. The
plan's test table now carries that row with its mutation - restoring the debit makes seed 11 decide again and the
drawn set `[7]`, which fails the assertion.

## Resolution

Resolved by: `A-020` (`1e51a3a`), the re-baselined A3 in `loop/tasks/T-013-ai-nation/acceptance.md`, the addendum in T-013's `D-008`, and the revised plan's own test table.
The ruling is in the repository rather than in a message, which is what the objection asked for. A3 now reads: every measured seed reaches an ending inside the step limit, a decision or a draw; at least two of the four decide; the drawn seeds are named in the record as the churn cases; the same seed twice gives a byte-identical state. D-008 carries my measured before-and-after table for all four seeds and names the drawn set as exactly `[7, 11]`. The plan carries the same table in its Risks section, puts the test change in this round with the mutation that proves it (restore the debit and seed 11 decides again, so the drawn set becomes `[7]` and the assertion fails), and the bar goes back up in T-018, whose A2 I have read and which does carry "at least three of the four measured seeds decide". Nothing is retuned and no seed is dropped.
