# O-1 - Population is both derived from the tiles and stored in the treasury

Status: RESOLVED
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

Resolved in round 1: D-001 revision 2's ownership table names population as the tiles' sum with no counter, D-004 holds seven and refuses gold and population, and A1 asserts the tiles' sum before and after a refused spend - commit ffc5a77.

## Architect response

Accepted, and the reviewer's preference is what I took: **the tiles own population, and nothing else
holds it.** Revision 1's D-004 said the treasury holds "the eight non-money resources", which counted
population, and that was the second home the objection names.

What changed:

- **D-001** now carries an ownership table: gold is the ledger's, population is the tiles' (the sum of
  `population` over the tiles the nation owns), and the other seven are the treasury's. It states, per
  resource, what A1's "the balance it holds" means, so A1 has one number per resource to test.
- **D-003** is rewritten around one owner per resource rather than around gold alone, with the
  population argument spelled out: the map is immutable, so a counter could never be brought back into
  line with it, which is exactly why gold has no second copy.
- **D-004** holds seven resources, not eight, and its `debit`/`credit` refuse a `gold` or `population`
  entry with a reason naming the owner. The byte form writes seven `resource:` lines; population is
  already written by the map's own tile lines, so a population line would be the second copy again.
- **`spend` refuses a cost that names population**, with the reason "population is not spent by this
  module; T-012 says where a recruited man comes from". That is the first of the two routes the
  objection offers: nothing in T-008 recruits, so the pool T-012 needs is T-012's to define, and a
  refusal keeps a caller from shipping a model that does not exist.
- **The A1 test asserts it**: population's balance is the tiles' sum before and after a refused spend,
  the seven treasury counters and the ledger's balance are byte-identical, and a population cost is
  refused with that reason.

Measured, on the demo map: p1's 40 tiles carry 222 population and p2's 40 carry 251, and `stocksOf`
returns those two numbers by summing the tiles every time it is called, so the number the objection
saw as a "real, non-zero quantity the counter would shadow" is now the only one there is.
