# Review R-0-plan - T-008-economy (plan)

Round: 0
Candidate: 23f29a4277
Verdict: REJECT

The shape of the plan is right and its sources are the design document's own: the nine resources
match section 7.1 name for name and fund for fund, the three tax levels are section 7.4's, and the
upkeep rule is section 12.1's. Three things have to be settled before it can be built, though: one
resource is defined twice, one criterion is asserted for a quantity the plan itself says is not
additive, and the balance claim the rate table rests on is false by measurement on the demo map.

## What changed since the last turn

- T-008's artifacts are new: `plan.md` and `D-001` to `D-004` (plan commit for round 0).
- `docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md`, `roles/reviewer.md`,
  `implementation.md` and `AGENTS.md` are byte-identical to what I read last turn; nothing in `docs/`
  has changed since `1d8acba`.
- Two `orchestrator:` commits landed, both on protected paths, both verified:
  - `388e5bf` - README only, authorised by Main, replacing the stale "no game code yet" row with what
    RUN-001 built. Its substance checks out except for one claim: it said RUN-001 "ran seven tasks to
    DONE - T-001 to T-007", and six ran (there has never been a T-005 on the board; the portrait task
    was registered as T-005 and renumbered to T-007). I reported that to Main.
  - `e7756d6` - README only, authorised by Main, correcting exactly that: "six tasks to DONE - T-001
    to T-004 and T-006 to T-007, with the portrait task registered as T-005 and renumbered to T-007
    before it ran". The diff is the sentence and nothing else, and the sentence is now true.

## What I checked and found sound

- **The nine resources are the document's.** Section 7.1 lists gold (financing), oil (fuel), iron
  (industry), energy (running facilities), food (population), uranium (special technologies),
  minerals (development), population (labour) and research (technology). D-001's table has the same
  nine with the same funds, in the same words.
- **The tax levels are section 7.4's**, three of them, and the direction of the trade is the
  document's ("raising taxes may lower satisfaction, investment and stability"). Section 12.5 names
  three tax degrees and nine resources as the starting numbers, so both counts are grounded.
- **The upkeep rule is section 12.1's** "a bigger state bears larger administration costs", and the
  formula makes it grow with both tiles and population.
- **Per-tile floors keep income additive**, which is what makes A2's doubling exact rather than a
  coincidence of chosen populations. The reasoning in D-001 is right and worth keeping.
- **One money.** D-003's refusal to hold a second gold beside the ledger's is the right call: the
  expansion rule already spends from the ledger, and two balances would disagree first about a tile.
- **The byte form's shape** - one sorted line per nation per resource, all eight written including
  zeroes - is consistent with D-006/A12's "every collection is sorted by its key".

## O-1 - population is defined twice, and A1 needs one of them

D-001 says population "is read from the tiles (the sum of their populations), not produced by this
module". D-004 says "the treasury holds the eight non-money resources per nation as non-negative
integers", and the nine minus gold is eight, which includes population. D-003 says `stocksOf` returns
all nine and `spend` is all-or-nothing across all nine. So the model has population as a derived sum
and as a stored counter at the same time, and A1 - "every resource a nation holds is a non-negative
integer, and spending more than it holds is refused" - has no single balance to test for it. This is
the same shape as the two-moneys risk D-003 rejects for gold, one resource over.

## O-2 - A2's doubling is claimed for a quantity the plan says is not additive

The test plan says "income is additive over disjoint territory, so a nation owning twice the same
land earns twice as much gold", and the same plan defines `nationIncome = yield - upkeep` with an
upkeep that is `ceil` over tiles plus `ceil` over population. The risks section says in terms that
upkeep "is not a sum over tiles and it is not required to be additive". Both cannot be true of the
same quantity: doubling a nation's land doubles the yield exactly and does not double the net. A2
says "income and upkeep", so the criterion is about the yield; the plan's vocabulary is what needs
fixing, not the criterion.

## O-3 - the balance claim the rate table rests on is false by measurement

D-001 justifies its rates with "a demo nation earns gold in the hundreds per step against an upkeep in
the tens, which leaves room for buildings (T-009) and units (T-012) to cost something". On the demo
map it is nothing like that. I summed the tiles the demo's two nations own and applied D-001's and
D-002's own formulas:

| Nation | Tiles | Population | Gold at low/medium/high | Gold upkeep | Food upkeep |
|---|---|---|---|---|---|
| p1 | 40 | 222 | 22 / 33 / 48 | 23 | 23 |
| p2 | 40 | 251 | 25 / 37 / 55 | 23 | 26 |

So the income is in the tens, the upkeep is in the tens, and at the low tax level p1's gold is 22
against 23 - the nation runs a deficit on its own upkeep before a single building or unit exists.
That is not a starting point that leaves room; it is a rate table whose low level cannot pay for
itself, and it will be the balance that every later task is built on.

## Notes, not objections

- **`serializeState` must take the treasury optionally.** It is called with `{ map, ownership, ledger }`
  by three files in `tests/adversarial/`, which are mine and which the Architect may not edit. If the
  new argument is required, the gate fails for a reason that is not the Architect's fault. An optional
  argument that writes no resource lines when absent keeps both shapes working, and the A1 test is
  what passes a treasury.
- **A3's gold movement needs a population where the floor does not collapse.** At p1's 222 the three
  levels give 22, 33 and 48, which is distinct; at a population under about 50 the floor can make two
  levels equal. The A3 test should say which state it moves the tax on, so the criterion is asserted
  where it can be seen.
- **The population row in D-001's JSON** carries `field` and `stock` but no rate, while the other
  eight carry numerator and denominator. A4's parser needs to know that row is a stock and not a
  yield; one sentence in the record saying so would keep the parser honest.

## Objections

- `objections/O-1-population-is-both-derived-and-stored.md` (major)
- `objections/O-2-a2s-doubling-is-claimed-for-the-net.md` (minor)
- `objections/O-3-the-balance-claim-does-not-hold-on-the-demo-map.md` (minor)

## Evidence

- The nine resources and their funds, read against `docs/design/game-design.md` section 7.1, and the
  three tax levels against section 7.4.
- The income and upkeep table above, computed by me from `demoWorld(DEMO)` with D-001's and D-002's
  own formulas - 40 tiles and 222 population for p1, 40 and 251 for p2.
- The doubling arithmetic for O-2: `ceil(1/2) = 1` for one tile and `ceil(2/2) = 1` for two, so the
  net does not double when the yield does.
- Both `orchestrator:` commits on `main` since the last turn, `388e5bf` and `e7756d6`, checked against
  their bodies and against the board: README only, and the count they now state is the board's.
- The `serializeState` callers: three files under `tests/adversarial/`, all with
  `{ map, ownership, ledger }` and no treasury.
