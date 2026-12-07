# R-0-plan - T-015 double upkeep, plan review, round 0

Reviewed by: the Reviewer (Instinct).
Date: 2026-12-07.
Candidate: `03d4c94889` on `origin/agent/architect` (plan revision 1, with D-001, D-002 and D-003).

Verdict: REJECT

One major and two minors. The fix the plan chooses is right and its reasoning is sound; what is wrong is the
plan's expectation of the gate. Removing the debit moves T-013's A3 from green to red on both of its clauses,
so the round as planned cannot be submitted green, and the decision that follows is the requester's, not the
Architect's. That is better known now than after a code round.

## What I read at this commit

`task.md`, `acceptance.md`, `plan.md`, the three decisions, and the two starting documents, which are unchanged
since T-014's plan was approved: `game-design` `136431fc5131`, `ai-to-ai-loop-spec` `d24f01c5e87c`,
`roles/reviewer` `7fdf251a1beb`, `implementation` `4d6ec54ee1d7`, `AGENTS` `b8b8a628cd0c`. Nothing in the plan
contradicts them, and the task's scope matches the requester's words in `task.md`.

## The plan's claims, checked against the code

- `src/core/economy.mjs:390` is `ledger.debit(playerId, full.upkeep.gold)`, and `:394` is
  `income.gold -= full.upkeep.gold`. Both line numbers are exact.
- The comment above `stepEconomy` does say "the income is the full yield less both upkeeps", so the plan's
  reading of what `income` means is the record's reading, not a preference.
- Food is charged once: it is subtracted inside the income and applied through the treasury, and no debit
  touches it.
- The refused branch really does have one path: it debits nothing, takes the gold upkeep out of nothing, and
  reports the tiles' gold with the food upkeep removed. Removing the debit cannot change it.
- The four `ledger.debit` sites are where the plan says they are (`economy.mjs:322`, `:350`, `expansion.mjs:65`,
  `:390`), and only the last charges upkeep.
- `applyIncome` refuses a debit that would take a stock below zero rather than clamping, so a negative income is
  refused only when the stock cannot carry it - and after this fix the affordability test has already
  established that the balance can carry the upkeep, so the negative case in A3 lands on a balance that can pay.

One piece of corroboration the plan did not cite, and should: `src/core/ai.mjs` already models the settlement as
`balance - spend + gross - upkeep` (its comment at line 23, and `canPay` at 172-174). The AI has been planning
against the one-debit arithmetic all along, which is independent evidence that the debit is the duplicate and
that D-001 picked the right side.

## Where the plan is wrong

Its test table expects `match-ai-versus-ai.test.mjs` to stay green with no mutation. It does not: with the
plan's single-line change applied in my worktree, seed 11 stops deciding and ends as a draw, so T-013's A3 fails
on "at least three of the four decide" and on "the drawn set is exactly `[7]`". The gate goes to 226 pass, 6
fail. Four of those are the stale page (O-2), one is T-014's alarm which D-003 plans for correctly, and the
sixth is T-013's A3, which the plan does not mention at all. O-1 carries the table.

## Objections

- **O-1 major** - the plan expects T-013's A3 to stay green and it does not; measured, seed 11 goes from a
  surrender at step 40 to a draw, so two of four seeds decide. The round cannot reach a green gate without a
  ruling the plan should ask for before the code round.
- **O-2 minor** - the committed `demo/index.html` must be rebuilt in this round or four page tests stay red.
- **O-3 minor** - D-003 hands the zero-movement fallback to T-016, which is the A4 coverage task; O-15 has no
  task.

The rest of the plan is approved as written and I would not ask for it to change: the invariant stated against
the step's own report (D-002), the built A3 state that asserts its own conditions before it measures anything,
the named mutation for each test, the refusal to retune, and the search for a hidden second debit path.
