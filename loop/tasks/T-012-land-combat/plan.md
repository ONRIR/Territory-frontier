# T-012 plan - land army and combat: eight unit types, and a fight that is not a headcount

Revision 1, 2026-12-07. Fifth task of RUN-002, and the largest. Candidate worktree `.worktrees/architect`.

## What the task asks for

An army of the eight land unit types section 4.1 lists, each with the eight attributes it names, and a
fight resolved with `P = B x T x S x E` so that terrain, supply and experience all matter and numbers
alone are not enough. Five criteria: the types and recruiting, the formula and its monotonicity, a
smaller supplied force beating a larger unsupplied one, capture and loss, and experience to level five
in the byte form.

## The numbers, and where each one comes from

Every number in this task is derived from something already in the repository or in the document. That
is the whole point of this section: the plan is not inventing a combat system, it is pricing the one the
document describes.

| Number | Source |
|---|---|
| unit costs, 25 to 50 gold | T-008's D-005: "25 to 50 gold a unit, and a first army of four at 100 to 200 gold", affordable by step 3 at medium tax |
| attack and defence per type | section 4.1's role and advantage column: infantry "low cost", tanks "high attack power", artillery "long range", recon "wider vision", special forces "mobility and flexibility", anti-air "protects forces", supply "improves sustainment", engineers "ease the advance" |
| terrain factors | T-001's `TERRAINS.difficulty`, already in the code: plains 1, forest 2, desert 3, mountains 4, river 2 |
| S | T-010's `supplyAt`, the one supply function in the repository |
| E | section 4.3's level table: 0, 25, 50, 75, 100 per cent |
| supply consumption | section 12.2's first line: "a big army needs more supply" |
| the "numbers are not enough" rule | section 4.2: "numerical superiority alone should not always win" |

## The model

**1. The eight types** (D-001). One table with cost, attack, defence, speed, range, supply consumption
and upkeep, all integers, costs inside T-008's 25 to 50 band. Two types have an effect this build cannot
give them yet and the record says so: recon's "wider vision" needs fog of war, which does not exist, and
anti-air's job needs aircraft, which arrive in RUN-003. Their values today are their raw attributes.

**2. The formula, in integers** (D-002). Each side's power is a product of four integer factors:

```
P = B x T x S x E
B = the force's base power: sum over its units of count x attack (attacker) or count x defence (defender)
T = the terrain factor, a percentage derived from the tile's difficulty (D-003)
S = the supply factor, an integer percentage from T-010 less the force's own supply draw (D-004)
E = the experience factor, a percentage from the unit's level (D-005)
```

The two powers are compared as products, never divided: `P_a > P_d` is the whole resolution. No float
ever enters the fight, and a test can assert a P by name because every factor is an integer.

**3. Terrain** (D-003). One derivation from T-001's difficulty, which the map already carries: the
defender's factor is `100 + 15 x (difficulty - 1)` and the attacker's is `100 - 15 x (difficulty - 1)`.
So plains is even ground at 100/100, forest and river are 115/85, desert 130/70, mountains 145/55. Water
is refused: land units do not fight on it. Engineers on the defending tile add 10 each, capped at 30.

**4. Supply** (D-004). Each side's S starts at T-010's `supplyAt` for the tile it stands on - the
defender on the contested tile, the attacker on the tile it attacks from - and then pays its own bill:
`S = clamp(supplyAt + 10 x supplyUnits - demand, 25, 100)`, where `demand` is the force's units' supply
consumption summed. That is section 12.2's "a big army needs more supply" made arithmetic: forty tanks
draw 120 and fight at the floor, while six infantry with a supply unit draw nothing and fight at full.

**5. Experience** (D-005). A unit record carries points from 0 to 100; the level is
`1 + min(4, floor(points / 25))`, so the document's 0, 25, 50, 75 and 100 are the level boundaries. The
factor is 100, 110, 120, 135, 150 per cent - section 12.2 says experience must not grant an exaggerated
edge, and 1.5x at the top is the smallest number that is still worth four won fights. A won fight gives
each surviving record +25 points, capped at 100.

**6. Resolution, loss and capture** (D-006). The attacker wins strictly (`P_a > P_d`); a tie holds the
tile for the defender, which is what "defences are strong but can be out-planned" (12.2) has to mean at
the arithmetic level. The winner's records keep `floor(count x P_win / (P_win + P_lose))` units each,
which is a rout for a mismatch and a bloodbath for a close fight; the loser's records on the contested
tile are removed entirely. A won fight at range 1 transfers the tile; a won fight at range greater than
1 is a bombardment - the losses apply and no tile changes hands.

**7. The two commands** (D-007). `recruit` and `move` join T-011's list with their rules: recruiting
costs gold through the economy's all-or-nothing spend and is capped by the tile's population, because
the economy's own note says "T-012 says where a recruited man comes from" and the map is immutable, so
population is a ceiling rather than a debit. Moving goes to a tile the nation owns (the units join the
stack) or to a tile another nation owns (a fight), never to unowned land - that is `expand`'s job.

**8. The byte form** (D-005). The unit line grows one field: `unit:<player>:<q>,<r>:<type>:<count>:<points>`.
T-011's D-005 said T-012 owns what a unit is, and A5 requires the level to be in the byte form; this is
the one change the form takes, it is stated in the record, and the duplicate-key rule is unchanged.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The eight types and their eight attributes, the cost band, and the two types whose special effect has no system yet. |
| D-002 | The formula in integers: what B is per side, why the comparison is a product with no division, and what P is not. |
| D-003 | Terrain factors derived from the difficulty the map already carries, the engineer's addition, and water refused. |
| D-004 | S per side, the army's own supply draw, and the supply unit's contribution. |
| D-005 | Experience: points, the level boundaries, the factors, the gain per won fight, and the byte form's new field. |
| D-006 | Resolution, survivor counts, ties, the loser's units, and bombardment at range. |
| D-007 | `recruit` and `move`: shapes, refusals in order, the population ceiling and what a move may not do. |
| D-008 | The balance argument: the concrete scenarios, their arithmetic, and why numbers still win at a large enough ratio. |

## Test plan

`tests/unit/army.test.mjs` and `tests/unit/combat.test.mjs`, one test per criterion, named for it:

- **A1**: every one of the eight types is in the table with the record's numbers; recruiting a known
  count deducts exactly `cost x count` and adds the count on the tile; an unknown type is refused rather
  than approximated; the population ceiling and the gold refusal are each refused with a reason and
  nothing written.
- **A2**: P computed by name for known B, T, S and E - and each of T, S and E moved with the other two
  held still moves P in the stated direction: terrain up for the defender, supply up, experience up.
- **A3**: D-008's scenario built in the test - six supplied, experienced infantry beat ten unsupplied
  ones, and the same fight with the roles swapped loses; and a forty-unit unsupplied force beats the six,
  so numbers still decide at a large enough ratio.
- **A4**: a won fight transfers the tile and removes the loser's units; a lost fight leaves the owner and
  both stacks as they were except for the attacker's losses; a tie holds the tile for the defender.
- **A5**: a unit that wins gains +25 points and levels at the document's boundaries, never passes level
  5, and the level is in the byte form - two states differing only in a unit's points differ in the bytes.

Plus `tests/unit/commands.test.mjs`: `recruit` and `move` validate, round-trip through the log's text
form, and appear in `COMMAND_TYPES`.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | army "A1: the eight types, the cost, and the refusals" |
| A2 | combat "A2: P for known factors, and each factor moves it" |
| A3 | combat "A3: a supplied experienced smaller force beats a larger unsupplied one" |
| A4 | combat "A4: capture, loss, and a lost fight that changes no owner" |
| A5 | army "A5: experience levels at the document's thresholds, capped at five, in the byte form" |

## Risks, and what is done about it

- **A formula that is really a headcount.** The whole task is section 4.2's sentence. D-008 states the
  ratios: supply and experience together swing a fight by up to 3.8x on supply and 1.5x on experience, so a
  6-unit force beats a 10-unit one by 3.6x, and a 40-unit force still beats the 6. The A3 test asserts both directions, so a change
  that made numbers everything would fail it.
- **A number invented rather than argued.** Every table in this plan cites where its number comes from -
  T-008's budget, T-001's difficulty, section 4.3's thresholds - and D-001 to D-005 each say so.
- **A unit type with no effect.** Recon's vision and anti-air's aircraft do not exist yet; D-001 says so
  instead of pretending their values model them.
- **A fight that depends on iteration order.** Resolution sums over records; the plan sorts by player,
  tile, type and points before summing so two states with the same units in a different order fight the
  same way, and a test builds the same fight with the records shuffled.
- **The byte form changing under T-011's feet.** The unit line gains the points field; D-005 states it,
  and T-011's duplicate-key and sort rules are unchanged.
- **A capture that ignores T-010.** Supply is read through `supplyAt` and nowhere else, so the A3 test
  fails if a fight ever computes supply of its own.

## Not doing

No ships, aircraft or missiles (RUN-003), no diplomacy, no building combat effects, no fog of war, no
rendering, no wall-clock timing. Nothing changes in the economy, buildings, supply or step engine except
the two commands joining the list and the optional `units` argument on `nationUpkeep`.
