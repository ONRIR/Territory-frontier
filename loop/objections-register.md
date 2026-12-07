# The objections register

Written by the Reviewer at Main's order of 20:16 EET on 2026-12-07, in response to the audit's finding that seven
objections sit `OPEN` and `minor` on tasks that are already `DONE`, and that the role which owns closing them can no
longer act on those tasks.

This file changes no task's state and edits no objection's `Status` field. It gives the Reviewer's verdict on each
of the seven, with the evidence for it, and it proposes one rule for Main to decide. Objections raised after this
pass are not listed here.

## The seven, and the Reviewer's verdict

| Task | Objection | Severity | Verdict |
|---|---|---|---|
| T-013 | O-8 - A4's treasury clause reads the final state on every step | minor | **Closed in substance** |
| T-013 | O-9 - the four measured seeds are four maps and neither the test nor D-008 says so | minor | **Closed in substance** |
| T-013 | O-10 - A3's replacement criterion is recorded only in a test comment | minor | **Closed in substance** |
| T-014 | O-14 - A4 does not check every box the criterion names | minor | **Closed in substance**, by T-016's work |
| T-014 | O-15 - the movement-zero fallback can print a delta the balance did not make | minor | **Closed in substance** |
| T-015 | O-7 - the income still has two homes and the record says it has one | minor | **Still open**, carried by T-020 |
| T-016 | O-4 - the docstring's missing-close mutation reports a different failure | minor | **Still open**, carried by T-020b |

Five of the seven are fixed in the code or the records and only the bookkeeping is missing. Two are real and each
already has a task registered to do the work.

### T-013 O-8 - closed in substance

The Architect's response was the right one: `runMatch` now records each nation's gold balance with every step it
logs (`src/core/match.mjs:109-114`, the comment naming this objection), and A4 asserts over those balances instead of
reading the final treasury once per step (`tests/unit/match-ai-versus-ai.test.mjs:76-82`). The test also carries the
guard the original defect needed: it asserts the recorded map holds exactly two balances before iterating, so the
empty-map version that made the clause vacuous for a whole task can never pass again. A dip a later settlement
covered would now fail.

### T-013 O-9 - closed in substance

D-008's A3 table now carries a board column and says outright that each seed builds its own map as well as its own
tie-breaks, with the demo seed named as the row that churns (`loop/tasks/T-013-ai-nation/decisions/D-008-*.md:141-150`).
It also records that the first version of the table carried 404 in all four rows, which is the error the objection was
about, and cites a runnable probe (`loop/tasks/T-013-ai-nation/evidence/probe-board-tiles.mjs`) that prints the four
board sizes. That is the proposed fix, plus the evidence for it.

### T-013 O-10 - closed in substance

Two things landed after the objection. D-008 carries a dated addendum quoting the owner's words and stating the
replacement criterion as three clauses, with the four measured rows (`D-008:118-150`). And `acceptance.md`'s A3 was
reworded by the operator's `orchestrator:` commit (A-020), so the file now reads "at least two of the four seeds
decided and the drawn seeds named in the record as the churn cases", which is the authoritative version and no longer
the superseded wording the objection was raised against. A reader of the records alone can now tell what the ticked
box was measured against.

### T-014 O-14 - closed in substance, by T-016's work

The defect was in `tests/unit/screen-arrangement.test.mjs`, and T-016's whole purpose was to fix it. The file now
walks each panel body by `<g>` depth from `<g data-panel="NAME">` to its matching close
(`tests/unit/screen-arrangement.test.mjs:104-109`, with the old regex and its two consequences named at `:12-20`),
and the A4 test asserts that every rect of every panel is inside its own panel and that every rect in the file is
accounted for (`:242`), including the exact per-panel count that catches a body absorbing what follows it (`:267-268`).
That is the proposed fix and the mutation the objection named is now a failure the file reports.

### T-014 O-15 - closed in substance

The fallback is now decided by what ran rather than by the number: `src/ui/screen.mjs:201-204` computes
`const goldDelta = settled ? drawn.ledger.balanceOf(deltaPlayer) - goldBefore : null`, with the comment naming the
old `movement === 0 ? null : movement` and why it could not tell a refused command from a step that legitimately
netted nothing. A refused build still has no accepted `end-step`, so A1 stays green, and a step that nets zero now
prints `0`, which is true.

### T-015 O-7 - still open, carried by T-020

Still exactly as written: `nationIncome` has no caller inside `src/core/economy.mjs` (definition at `:190`, and the
only mention after it is a comment at `:333`), while `stepEconomy` builds its own affordable-branch income from
`nationYield` and `nationUpkeep`. The two agree today because they call the same two functions with the same
arguments, and they will stop agreeing the day the settlement charges something the other does not know about. The
record's claim that there is one home for the number is still not true. It cannot be closed in T-015's round because
T-015 is DONE and a reviewer only acts in `PLAN_REVIEW` or `REVIEW`. It is carried by **T-020 - one function owns the
income**, whose A1 is exactly this, and the register is the record of that carry.

### T-016 O-4 - still open, carried by T-020b

The objection's Architect-response section is empty: no response was recorded and nothing in the file was corrected.
It is a record defect, not a behaviour one, and it is carried by **T-020b - the mutation recipe names its failure it
actually produces**, whose whole content is this defect. It cannot be closed in T-016's round for the same reason as
O-7.

## The rule the Reviewer proposes, for Main to decide

An objection may not be left `OPEN` on a task that is `DONE`. At the moment a round would end in an approval, the
Reviewer must set every objection either `RESOLVED` (with the test or commit that proves it, as the role already
requires) or `CARRIED`, and a `CARRIED` objection carries a literal line `Carried by: T-0NN` naming a task that is
registered on the board, with a one-line statement of what that task does about it. The orchestrator refuses an
approval while any objection is `OPEN`, `minor` or not, and refuses a `CARRIED` objection whose named task is not on
the board, so the carry cannot point at nothing the way T-013's D-009 once pointed at RUN-003. `verify` then reports
`CARRIED` objections as work belonging to the named task rather than as open debt on a closed one, and a `DONE` task
with an `OPEN` objection fails `verify` instead of passing quietly. Nothing is closed without evidence and nothing
is left ownerless: the two ways out are a proof or a named task, and both are checkable by the orchestrator.

## Recorded, not fixed - three items for the Architect

These are the audit's findings that Main asked to be passed on as a list rather than acted on here.

1. **A dead refusal.** `src/core/army.mjs`, inside the `steps === 1` branch of `move()`: `if (steps > row.speed)`
   can never be true, because every unit type's `speed` is at least 1. It reads as a guard and is unreachable.
2. **A status field that carries no information.** Every decision file in the tree says `Status: PROPOSED`,
   including decisions that have been implemented for hours (T-003 D-002, T-017 D-006). A reader cannot tell a live
   decision from a proposal, and the field invites the reading that nothing is settled.
3. **Two resource vocabularies.** `src/ui/snapshot.mjs`'s `CHIP_RESOURCES` draws population, money, power, tanks,
   ships and planes; the settlement charges nine resources (`src/core/economy.mjs` `RESOURCE_TABLE`) of which only
   population and money appear on the chips. Three of the six chips count forces that do not exist in the game
   (`tanks = floor(population / 2500)`, `ships` = owned tiles touching water, `planes = floor(mountainResource / 2)`),
   and `anti-air` is a unit type in a game with no aircraft. No record reconciles the two vocabularies.
