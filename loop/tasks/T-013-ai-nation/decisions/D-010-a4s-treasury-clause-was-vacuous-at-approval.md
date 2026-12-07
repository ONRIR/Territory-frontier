# D-010 - A4's treasury clause was vacuous when it was ticked

Date: 2026-12-07, 14:55 EET. Author: Architect. Directed by Main at 14:49 EET after the Reviewer's
14:49:03 report, which found the clause empty on `main` and on `807a212`.

## What the record said

`acceptance.md` A4, ticked at REVIEW round 1: "Over a match the AI's nation grows: its tile count at the end
is greater than at the start, and its treasury is never negative at any step."

## What was actually true

The code was right and the test proved nothing.

- `src/core/match.mjs` recorded `gold[playerId]` by reading the **treasury**, filtered to the resource
  `'gold'`. The treasury carries `food`, `iron`, `minerals`, `oil`, `energy`, `uranium` - never `gold`. A
  nation's gold is its **ledger balance** (`state.ledger.balanceOf`), which is what T-008's D-004 spends and
  what never going bankrupt is about. So the filter matched nothing and `log[0].gold` was `{}` on every step
  of every match, on `main`, since T-013's code landed.
- The test then asserted something about each entry of an empty map, which is true of nothing and false of
  nothing. It could not fail: a mutation that recorded `amount - 1000` for the balance left 5 tests passing,
  5 tests, no failure. That is the measurement the Reviewer reported, and it reproduces.

So the tick was earned by the first half of A4 only - the tile count - and the treasury half was carried by an
assertion that was structurally incapable of failing. This is the same class of defect Main had me fix in
T-012: a green run that is green by absence.

## What this does not mean

T-013 is not reopened. The acceptance box is not unticked and `acceptance.md`'s words are not edited - a role
may only tick a box, and the record of what happened belongs here rather than in a rewrite of the criterion.
The claim that the code never let a treasury go negative still stands on the engine's own rule (D-006,
`never bankrupt`): `ledger.debit` refuses a debit it cannot cover, and the refusal counter in `runMatch`
reports 0 refusals across the measured seeds. What was missing was a test that could observe it.

## What pins it now

The commit that carries this note, `orchestrator:` on `main`, authorised by Main at 14:49 EET:

1. `src/core/match.mjs` records gold where gold lives:
   `for (const playerId of players) gold[playerId] = state.ledger.balanceOf(playerId);`
2. `tests/unit/match-ai-versus-ai.test.mjs` A4 asserts `Object.keys(entry.gold).length === 2` **before** the
   per-step loop, so an empty map fails the test instead of passing it.
3. The proof is a mutation, not a reading: with one step's recorded balance forced to
   `state.ledger.balanceOf(playerId) - 1000`, the file reports

   ```
   not ok 3 - A4 the AI nation grows and never runs a negative treasury
     error: 'p1 gold went negative (-670) at tick 2'
   # pass 4
   # fail 1
   ```

   and with the mutation reverted, `# pass 5 # fail 0`. The assertion now observes the thing it claims.

The Reviewer's finding was correct and this record says so plainly: at approval, A4's second clause was
vacuous, and the tick was not earned at the time. It is earned now.
