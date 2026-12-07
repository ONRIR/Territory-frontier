# O-1 - Population is both derived from the tiles and stored in the treasury

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-001 says the population stock is read from the tiles, D-004 says the treasury holds the eight non-money resources including it, and A1 has no single balance to test for a resource defined in two places.

D-001: "`population` is read from the tiles (the sum of their populations), not produced by this
module." D-004: "The treasury holds the eight non-money resources per nation as non-negative
integers." Nine resources less gold is eight, and population is one of them, so the treasury holds a
population counter beside the tiles' sum. D-003 then makes `spend` all-or-nothing across all nine,
which means a population spend has to debit something: either the derived sum, which the immutable
map cannot change, or the counter, which can then disagree with the tiles - the exact failure D-003
rejects for gold, one resource over. A1 asks that "every resource a nation holds is a non-negative
integer" and that "spending more than it holds is refused without changing any stock", and for
population the plan does not say which number that is.

## Evidence

- `D-001-the-nine-resources.md`: "Population is a stock, not a yield. `population` is read from the
  tiles (the sum of their populations), not produced by this module."
- `D-004-the-treasury-and-the-byte-form.md`: "The treasury holds the eight non-money resources per
  nation as non-negative integers", and the byte form writes "one line per nation per resource ...
  All eight are written, including the zeroes".
- `plan.md`, approach 2 and 5: "the eight resources that are not money, held as non-negative
  integers per nation" and "`nationYield`, `nationUpkeep`, `nationIncome` = yield - upkeep".
- `D-003-one-money.md`: "`stocksOf` returns all nine, reading gold from the ledger, and `spend` is
  all-or-nothing across all nine."
- Measured on the demo map: p1 owns 40 tiles with 222 population, p2 40 tiles with 251 - so the
  derived sum is a real, non-zero quantity that the treasury's counter would have to shadow.

Proposed fix: name which store owns population, make the other read it, and say in D-001 which number A1's balance is.

Say which store owns population and make the other read it. Either the tiles own it - `stocksOf`
sums the tiles, the treasury holds seven, and `spend` refuses a population cost with a stated reason
until T-012 owns recruitment and can say where a recruited man comes from - or the treasury owns a
pool that the tiles seed at setup, in which case say how the two are kept from drifting and write the
pool into the byte form so a state with a different pool has different bytes. Then state in D-001
which one A1's "the balance it holds" means.
