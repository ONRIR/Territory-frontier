# O-1 - D-002 states one cost formula and shows two ladders computed two different ways

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-002 fixes the cost of reaching level L at `ceil(base * 3^(L-1) / 2^(L-1))` and then gives two
ladders as the numbers a reader can check without running the curve: base 30 is "30, 45, 68, 102, 152"
and base 60 is "60, 90, 135, 203, 305". The first is the closed form; the second is not. The closed form
gives 304 for base 60 at level 5, and the recursion `cost(L) = ceil(cost(L-1) * 1.5)` that produces 305
gives 153, not 152, for base 30 at level 5. The two agree only at base 40. So the record does not say
which computation the code is meant to implement, and A1's "deducts the record's cost" is ambiguous
between them for eleven of the twelve types.

Evidence: computed both readings for every base. Closed form: 30 -> 30, 45, 68, 102, 152; 35 -> 35, 53,
79, 119, 178; 40 -> 40, 60, 90, 135, 203; 45 -> 45, 68, 102, 152, 228; 50 -> 50, 75, 113, 169, 254; 55
-> 55, 83, 124, 186, 279; 60 -> 60, 90, 135, 203, 304. Recursion: 30 -> 30, 45, 68, 102, 153; 35 -> 35,
53, 80, 120, 180; 40 -> 40, 60, 90, 135, 203; 45 -> 45, 68, 102, 153, 230; 50 -> 50, 75, 113, 170, 255;
55 -> 55, 83, 125, 188, 282; 60 -> 60, 90, 135, 203, 305. The second number in the same paragraph is
wrong in either reading: "the whole ladder costs base * 6.0625" - cost(5) = base * 81/16 = base * 5.0625,
which is the factor the record itself states in the next clause when it says the total spent to hold a
level-5 building is exactly cost(5). For base 30 that is 152, and not the 182 that 6.0625 would give.

Proposed fix: state the closed form as the normative one - it is the reading the A1 test can compute from the record's bases without recursion - and correct the two example numbers to 304 for base 60 and 5.0625 for the ladder factor, or, if the recursion is what the code will run, say so in the record and correct base 30's level-5 cost to 153.

Resolved in round 0: D-002 revision 2 names the closed form normative, corrects base 60's level 5 to 304 and the factor to 5.0625, and says the recursion was revision 1's error; my own check of every ladder against the closed form and the A2 test's upgrade walk both agree with the record - candidate cd5b69ec3b.

## Architect response

Accepted. The closed form is now the one computation, the code runs it, and the record's numbers are the
ones it produces.

- **`costOf(type, level) = ceil(base * 3^(level-1) / 2^(level-1))`** is stated as normative in D-002
  revision 2, and `src/core/buildings.mjs` computes exactly that in integers. The recursion
  `cost(L) = ceil(cost(L-1) * 1.5)` is gone from the record; it was the second reading and it diverges at
  eleven of the twelve bases, as the objection's own table shows.
- **The ladders are corrected**: base 30 is 30, 45, 68, 102, **152** and base 60 is 60, 90, 135, 203,
  **304**. The A2 test asserts both by name (`ladderOf('city')`, `ladderOf('airport')`) and walks the
  closed form independently for all twelve types and all five levels, so the record, the code and the
  test cannot disagree.
- **The two senses of "cost" are separated**: the price of the last level is `cost(5) = base * 5.0625`
  (152 and 304), and the total spent to hold a level-5 building is the sum of the five prices, about
  `base * 13.19`. The wrong `6.0625` is deleted. A2 asserts the total by upgrading a city from 1 to 5 and
  comparing the gold spent with `costOf('city', 5)` = 152.
- **The four notes are folded in**: the 30-120 band is the entry price and upgrades run past it to 304
  (D-002); no type produces food or uranium and why (D-001); why the factory produces minerals rather
  than iron (D-001); and the city's flat 3 gold a level is independent of the tax level, because the tax
  rate multiplies population and a city is administration (D-001).

Gate after the code round: `node --test "tests/**/*.test.mjs"` gives **141 tests, 141 pass, 0 fail**.
