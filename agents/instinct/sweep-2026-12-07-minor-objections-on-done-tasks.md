# Sweep: the seven minor objections left OPEN on DONE tasks

Run by the Reviewer on 2026-12-07 at 22:05 EET, at Main's direction, against `origin/main` at `1effa47`'s parent
(`daa4712`) plus the reviewer's own branch.

The population: every objection in `loop/tasks/*/objections/` whose `Status` was `OPEN` on a task whose state is
`DONE`. That is seven, and no more: T-013 O-8, O-9 and O-10, T-014 O-14 and O-15, T-015 O-7, T-016 O-4. Nothing else
in the loop is open on a closed task.

**Result: five closed, two genuinely open.** The five were fixed by work that landed later and were never marked,
which is the failure mode this sweep exists for: the fix is in the code, the register still says OPEN, and `verify`
keeps reporting a debt nobody owes. The two that remain open are real, and neither is mine to fix.

| Task | Objection | Verdict | What closed it, or what it needs |
|---|---|---|---|
| T-013 | O-8 the treasury clause read the final state | **CLOSED-BY-SWEEP** | `match.mjs` logs each nation's ledger gold per step; A4 asserts over `entry.gold` and guards the empty-map vacuity |
| T-013 | O-9 the four seeds are four maps | **CLOSED-BY-SWEEP** | D-008's board column with measured tile counts (404/389/386/400) and a probe script |
| T-013 | O-10 the replacement criterion only in a test comment | **CLOSED-BY-SWEEP** | D-008's dated addendum quoting the owner; `acceptance.md` untouched, as the protocol requires |
| T-014 | O-14 A4 does not check every box | **CLOSED-BY-SWEEP** | the test walks bodies by `<g>` depth, applies transforms, accounts for every rect; I re-ran its own mutation and it now fails 6 |
| T-014 | O-15 the zero-movement fallback | **CLOSED-BY-SWEEP** | `screen.mjs` decides from an accepted `end-step`, not from the number |
| T-015 | O-7 the income still has two homes | **STILL OPEN** | `stepEconomy` builds its income inline; T-020 owns the fix |
| T-016 | O-4 the docstring's mutation recipe is wrong | **STILL OPEN** | one paragraph in `tests/unit/screen-arrangement.test.mjs`; the wrong sentence is still there |

## The two that stay open, and what each needs

**T-015 O-7 - the income has two homes.** Verified at the tip, not from the file: `src/core/economy.mjs:398-401`
builds the affordable branch's income itself - `const gross = nationYield(...)`, then `income.gold -= full.upkeep.gold`
- instead of taking it from `nationIncome`. The two agree today because both call the same two functions with the same
arguments, which is exactly the shape that let the double charge survive nine tasks. What it needs: T-020, "one
function owns the income", which is in `PLAN`. T-020's acceptance carries one checkbox and should name `stepEconomy`'s
affordable branch explicitly, or the next round will satisfy it by tidying the card instead. I cannot close it, and I
would not: the objection's own sentence - "they will stop agreeing the day `stepEconomy` charges anything the other
function does not know about" - is still true.

**T-016 O-4 - the mutation recipe misdescribes its own failure.** Verified: the docstring of
`tests/unit/screen-arrangement.test.mjs` still says, at line 28, "drop one `</g>` from the drawing: the walk reports the panel
unclosed instead of reading an empty body", and the measured behaviour is that one dropped `</g>` makes the body
absorb the following panel and fails the count assertion, while the unclosed branch needs a second drop. What it needs:
one paragraph replacing that line with what the two mutations actually show. It is a two-minute edit, and I have not
made it: `tests/unit/**` is outside the Reviewer's write scope, so it is the Architect's or an authorised commit.
Everything else in that docstring is now accurate, including the mutations this sweep re-ran.

## The rule, so this does not happen again

Two candidate rules; I am picking one.

**(a) The Reviewer may close a minor objection on a DONE task, and every closure must say what closed it.** Chosen.

The mechanism is already there: `loop/tasks/*/objections/**` is in the Reviewer's write scope, and a sweep closure is
a normal commit with a `Status:` change and a `Closed by:` line naming the commit, file or line that did the work. The
rule that makes it safe is the second half - a closure without a `Closed by:` line is not a closure - plus one line in
`verify`: it lists every objection whose status changed outside a review turn, with the line that justified it. Then a
silent close is visible in the same report that a silent open is visible in now.

Cost: nothing per sweep. One line in `docs/protocol/implementation.md`, one in `AGENTS.md`, and one `verify` line that
prints what it finds. The risk is that a Reviewer could close something it should not; the `Closed by:` requirement
turns that into a claim a reader can check in one command, which is the same standard the rest of the register runs on.

**(b) A scheduled sweep round.** Not chosen. It needs a turn the board cannot create: every turn in this loop belongs
to a task in `PLAN_REVIEW` or `REVIEW`, so a sweep would have to be a synthetic task or an operator-run command, and
either way it costs a full round - gate included - to do what a five-line commit does. It also does not fix the cause:
the objections accumulated because nothing was looking between turns, and a sweep round is one more thing that happens
only when somebody remembers to schedule it.

## What this sweep changed

Five objection files, `Status: OPEN` to `Status: RESOLVED`, each with a `## Reviewer closure (sweep, ...)` section
naming what closed it and the evidence I re-checked myself. Two left exactly as they were. No source file, no test and
no `acceptance.md` was touched.
