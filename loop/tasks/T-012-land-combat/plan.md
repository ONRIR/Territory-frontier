# T-012 plan - land army and combat: eight unit types, and a fight that is not a headcount

Revision 2, 2026-12-07. Fifth task of RUN-002, and the largest. Candidate worktree `.worktrees/architect`.

Revision 2 answers R-0-plan's six objections in the record each one names: the `move` order now classifies
the destination before it limits distance (D-007), the byte form carries the level beside the points and the
parser refuses a contradiction (D-005), the two command shapes use the repository's one-token tile and their
counts are 5 and 6 (D-007), the balance sentences state the ratio and the floor their own arithmetic gives
(D-008, D-004, D-005, D-001), engineers are no longer dominated by infantry (D-001), and the four existing
assertions this round rewrites are named below. Beyond engineers' defence column, no table changed and none
of the three fights did: the reviewer recomputed them and they held.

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
each surviving record +25 points, capped at 100. The byte form carries both the points and the level the
serialiser computes from them, and the parser refuses a line whose level contradicts its points, so A5's
"the level is part of the state the byte form carries" is true and the two cannot disagree.

**6. Resolution, loss and capture** (D-006). The attacker wins strictly (`P_a > P_d`); a tie holds the
tile for the defender, which is what "defences are strong but can be out-planned" (12.2) has to mean at
the arithmetic level. The winner's records keep `floor(count x P_win / (P_win + P_lose))` units each,
which is a rout for a mismatch and a bloodbath for a close fight; the loser's records on the contested
tile are removed entirely. A won fight at range 1 transfers the tile; a won fight at range greater than
1 is a bombardment - the losses apply and no tile changes hands.

**7. The two commands** (D-007). `recruit <player> <q>,<r> <type> <count>` and
`move <player> <q>,<r> <toQ>,<toR> <type> <count>` join T-011's list, with the tile written the way every
other command writes it - one `q,r` token - so their token counts are **5 and 6**, the same counting
`expand`'s 3 and `build`'s 5 use. The unit type travels in a field named `unit`, because `type` is the
command's own type - the same reason `build` carries `building` - and the written line is unaffected. Recruiting costs gold through the economy's all-or-nothing spend and is
capped by the tile's population, because the economy's own note says "T-012 says where a recruited man
comes from" and the map is immutable, so population is a ceiling rather than a debit. A move classifies its
destination before anything limits it: the nation's own tile is a stack join limited by speed, another
nation's tile at distance 1 is an attack limited by speed, another nation's tile beyond one hex is a
bombardment limited by range alone, unowned land is refused because that is `expand`'s job, and water is
refused. A type whose range is 1 can never bombard.

**8. The byte form** (D-005). The unit line grows two fields:
`unit:<player>:<q>,<r>:<type>:<count>:<points>:<level>`. T-011's D-005 said T-012 owns what a unit is, and
A5 requires the level to be in the byte form; the serialiser writes the level it computes from the points,
the points stay the only stored fact, and the parser refuses a line whose level contradicts its points. The
duplicate-key rule is unchanged, and the key stays player, tile and type - the level is not part of it.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The eight types and their eight attributes, the cost band, the two types priced for their effect on a factor rather than their attributes, and the two whose special effect has no system yet. |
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
  5, and the level is in the byte form - the bytes of a 100-point unit read level 5, two states differing
  only in a unit's points differ in the bytes, and a hand-written line whose level contradicts its points is
  refused rather than trusted.
- **The domination test** (O-5): walk the eight rows and fail when one is at least as good as another on
  every attribute - lower better for cost, upkeep and supply draw - and better on one.
- **The bombardment assertions** (O-1): artillery at distance 2 with range 3 resolves as a bombardment and
  the tile's owner does not change; artillery at distance 4 is refused; infantry at distance 2 is refused.

Plus `tests/unit/commands.test.mjs`: `recruit` and `move` validate, round-trip through the log's text
form, and appear in `COMMAND_TYPES` - each line built with `commandLine(...)` and parsed back, so a shape and
its token count cannot drift apart again.

## Four existing assertions this round rewrites

Not new tests - assertions that pin the four-command world and the unit line without experience. Each is
rewritten to the new shape and none is deleted, because each is the only assertion that pins what it checks:

| Assertion | Becomes |
|---|---|
| `tests/unit/simulation.test.mjs:294`, `unit:p1:<q>,<r>:infantry:3` | the same line with its two new fields, `...:infantry:3:0:1` |
| `tests/unit/commands.test.mjs:15`, `COMMAND_TYPES` is the four types in order | the six types in order: `expand`, `build`, `upgrade`, `end-step`, `recruit`, `move` |
| `tests/unit/commands.test.mjs:16`, a `recruit` command is refused as unknown | a valid `recruit` command validates, and an unknown *type* is what the refusal test uses |
| `tests/unit/commands.test.mjs:81`, `parseCommandLine('recruit p1 3,4')` throws `/not a command line/` | that line parses and round-trips as a five-token command |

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
  instead of pretending their values model them. Engineers and supply are the two types whose value is in a
  factor rather than in their attributes - T and S - and D-001 states that rather than leaving the table to
  imply engineers are a worse infantry.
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
the two commands joining the list and the optional `units` argument on `nationUpkeep`. Four existing
assertions do change - the four in the table above - because this round changes the shapes they pin.
