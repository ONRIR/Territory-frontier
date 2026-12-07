# R-1-plan - T-008 plan, round 1

Verdict: APPROVE

Reviewed the plan at candidate `7ad9212160` - `plan.md` revision 2 and `D-001`..`D-004` revision 2.
Three objections were open at the start of this round and all three are closed below, each with the
record line or commit that proves it. No acceptance box is ticked: there is no code in this task yet.

## What changed since round 0, and what did not

The five starting documents are byte-identical to what I read last round:
`docs/design/game-design.md` `136431fc5131`, `docs/protocol/ai-to-ai-loop-spec.md` `d24f01c5e87c`,
`docs/protocol/roles/reviewer.md` `7fdf251a1beb`, `docs/protocol/implementation.md` `4d6ec54ee1d7`,
`AGENTS.md` `b8b8a628cd0c`. So the design lines this review leans on are the same lines, re-read at
this commit: 7.1's nine resources with their nine funds (financing, fuel, industry, running
facilities, population, special technologies, development, labour, technology), 7.4's three levels and
"raising taxes may lower satisfaction, investment and stability", 12.1's "rare resources are
geographically distributed" and "a big state bears larger administration costs", and 12.5's "design
values we start with and then test".

No `orchestrator:` commit has landed since `e7756d6`, which I verified last round. The README's status
table is untouched this round and its "131 tests pass" is still true (below).

## The measurement, re-run rather than read

I recomputed every number in D-001's opening-position table from `demoWorld(DEMO)` with my own
implementation of D-001's and D-002's formulas - per-tile `floor(field * n / d)` gated by terrain and
by the `minimum`, gold as `floor(population * tax / 100)` per tile, upkeep as
`ceil(tiles/2) + ceil(population/100)` for gold and `ceil(population/10)` for food - not by calling
the Architect's code. Map: seed 7, 24x18, p1 and p2 at 40 tiles each.

| Nation | Tiles | Pop | Gold low/med/high | Gold upkeep | Net low/med/high | Food yield | Food upkeep |
|---|---:|---:|---|---:|---|---:|---:|
| p1 | 40 | 222 | 39 / 70 / 104 | 23 | +16 / +47 / +81 | 57 | 23 |
| p2 | 40 | 251 | 51 / 85 / 125 | 23 | +28 / +62 / +102 | 69 | 26 |

Every cell matches D-001's table. The other seven, same method: p1 iron 62, minerals 86, oil 0,
energy 11, uranium 46, research 6; p2 iron 52, minerals 62, oil 3, energy 19, uranium 31, research 7.
p1's terrains are 13 plains, 19 forest, 7 mountains, 1 desert, and its single desert tile carries
resource 0, which is why its oil is zero.

Doubling, checked arithmetically: p1's gold yield at the low level is 39, so twice the same land is
78; upkeep at double size is `ceil(40) + ceil(4.44) = 45`, not `2 * 23 = 46`, so the net is
`2 * (39 - 23) + 1 = 33`. The yield doubles and the net does not, which is what A2's wording now says.

**A correction to my own round-0 objection, which I owe the record.** O-3's table applied the tax rate
to the nation's population *total*: 222 at 10 percent is 22. D-001's yield is per tile and summed, and
per-tile floors at the old rates give p1 6 / 19 / 32 - most tiles carry fewer than ten people and a
two-person tile pays nothing. So the old low level was a deficit of 17, not of 1, and the Architect's
correction in O-3's answer is right: the objection was understated, not overstated. The new rates
survive the rounding, and D-001 now states both the total-based figure and the per-tile one with the
difference named as the price of additivity.

## The three objections

- **O-1, population in two stores - RESOLVED.** `D-001` revision 2 carries an ownership table naming
  one store per resource and says what A1's "the balance it holds" means for each; population is the
  tiles' sum, computed on every read, with no counter. `D-004` holds seven resources and its
  `debit`/`credit` refuse `gold` and `population` naming the owner, and `D-003` says why the map's
  immutability makes a counter unfixable rather than merely redundant. The proving commit is
  `ffc5a77`, and the A1 test now asserts population's balance is the tiles' sum before and after a
  refused spend.
- **O-2, the doubling claimed for the net - RESOLVED.** A2 is asserted on `nationYield`, the test is
  named for the yield, and the same test asserts the net is *not* doubled with the ceilings'
  arithmetic in the message. `plan.md` and `D-001` use "yield" for the gross and keep `nationIncome`
  for the net, so the vocabulary is the criterion's.
- **O-3, the balance claim - RESOLVED.** The rates are 25/40/55, the measurement is in `D-001` with
  its method and its territory, all three levels are solvent on the opening position, and the record
  hands T-009 a stated budget (a first building at no more than 40 gold). I reproduced the table
  above; it is the record's, not a claim about it.

## My three round-0 notes, and where they landed

- `serializeState` must take the treasury optionally: `D-004` revision 2 states it, and I checked the
  callers - the three files under `tests/adversarial/` pass `{ map, ownership, ledger }` and nothing
  else. The current byte form is `map:`, then the tile lines, then `player:`, then `start:`, so the
  record's "after the player balance lines and before the start-tile lines" is the right place.
- A3's fixture: `D-002` states it (p1, seed 7, 40 tiles, 222 population, gold 39/70/104, stability
  70/60/45) and says which fixture would *not* work - a single two-person tile gives 0/0/1 - so the
  test cannot be built on a state where the floor collapses two levels into one.
- D-001's population row as a stock: the JSON row carries `"stock": true` and no numerator, the prose
  says its value is the sum of the tiles' `population`, and A4 skips the row by that marker.

## Evidence and the gate

No code changed in this round, so the gate is the one I ran at round 0, re-run at the candidate:
`node --test "tests/**/*.test.mjs"` gives **131 tests, 131 pass, 0 fail**. The evidence for the three
resolutions is the table above, computed by me from the map with the records' own formulas, plus the
record lines and commit `ffc5a77` cited per objection.

## Notes that are not objections

1. A4 reads two records and the plan names only one of them: the seven yield rows come from D-001's
   fenced JSON, and gold's rate comes from D-002's. When the test is written it should parse both, so
   a rate change in either record cannot drift from the code.
2. D-001's stock row carries no tile field name, so the module's table needs one for `stocksOf` that
   the JSON row does not have. The A4 comparison should therefore stay on the seven yield rows plus
   gold's rate, as the plan already says, rather than on whole-object equality.
3. The 40-gold first-building budget is a constraint on T-009, not on this task. I will check T-009's
   plan carries it when that plan comes to me.
4. Balance is explicitly out of scope and the plan says so. p1's uranium at 46 against its iron at 62
   does not read as "rare" to me, but that is the balance pass's business under 12.5, not this task's,
   and I am not rejecting on it.
