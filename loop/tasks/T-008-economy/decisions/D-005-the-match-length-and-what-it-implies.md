# D-005 - The match model, and the budgets T-009 and T-012 inherit

Revision 3, 2026-12-07. Revision 1 took the match length from the design document's 25-minute line and
was wrong: the owner corrected the target the same day, and the rule now lives in the repository's own
design decisions rather than in this record. Revision 2's pace table did not reproduce - it described a
method it did not implement, because its 40-tile start was seeded from the richest tiles rather than
from the opening position - so revision 3 ships the script and states the territory.

**The rule has one home: `docs/design/decisions.md` D-004.** It is dated 2026-12-07, it is the owner's
own terms, and it supersedes the design document's section 12.5 line ("longest quick-match duration: 25
minutes targeted") and section 11's "15-25 minutes targeted" badge, because he owns the design. This
record does not restate the rule; it derives from it, and T-009 and T-012 read the same decision.

## What the win condition means in our terms

D-004: a match ends when one player or team **controls the whole map**, or by a **peace vote**; a 1v1
can end in minutes on a **surrender**; there is **no fixed match time**.

- **"Controls the whole map"** is a question the state can answer at any step: every tile that has an
  owner belongs to the same nation, and that nation owns at least one tile. Equivalently, every other
  nation owns none. It is a predicate over ownership, not over time, and it is cheap: the engine
  already knows each nation's count.
- **A surrender** is a command from the losing player, not a rule. It is not modelled yet: T-011's step
  engine owns the map-control check, and the command that ends a match early lands with the screen that
  offers it. Until then, a match ends on the predicate.
- **A peace vote** is a command too, and it needs the players' agreement, so it belongs with the
  multiplayer work rather than with this build. Recorded here so that no later task reads D-004 and
  assumes a timer exists somewhere.

## The length, and the step

D-004: a typical match is **8 to 10 minutes**, a 1v1 can end in minutes, a balanced game can run 15 or
more. The document gives match lengths and not step lengths, so the step is a stated design value in
this build: **30 seconds of real time**, which makes a typical match **16 to 20 steps**. Nothing in the
simulation may assume a match ends at a fixed step; the step count is a measurement of the balance, not
a rule the engine reads.

## The pace, measured

What a nation can cover, using the repository's own rules - `expansionCost` (base 10, terrain and
distance factors), T-001's ledger, D-001's yields and D-002's medium level, on the demo map (seed 7,
24x18, **400 land tiles** of 432). Each step: credit the net gold `nationIncome` reports, then take the
cheapest adjacent unowned tile the balance covers, until nothing is affordable. That is the fastest a
nation can expand, because it spends nothing on buildings or units.

**The script ships with this record: `loop/tasks/T-008-economy/evidence/pace.mjs`.** Run it and the
table below is what it prints. The start territory is stated in the script because revision 2 of this
record got it wrong: it grew a 40-tile territory from the richest adjacent tiles, which gave that
territory far more population than the opening position actually has, and its numbers were therefore
higher than a reader who used the demo's real territory got. A forty-tile start here is the demo map's
own p1 territory, the 40 tiles and 222 population D-001 measures. Ties - two tiles of equal cost or
equal population - break in map order, and that is worth a tile or two in a cell, which is the other
reason the script is in the repository rather than the table being the source.

| Start | Gold reserve | Tiles after step 1 | Total control at step |
|---|---:|---:|---:|
| 1 tile (the richest land tile) | 0 | 2 | 14 |
| 1 tile | 100 | 33 | 10 |
| 40 tiles (the demo's p1 territory) | 0 | 55 | 9 |
| 40 tiles (the demo's p1 territory) | 100 | 86 | 8 |

So expansion alone finishes inside the target with room to spare: the fastest possible finish is step 8,
and the slowest of these four is step 14. A match that lasts 16 to 20 steps is therefore one where
**both** players are also building and fighting rather than racing for tiles - and the fastest races are
the fragile ones, because a player who spent every coin on tiles has nothing to defend them with when
T-012's units arrive. The compounding is the loop: every tile adds population, so income rises with
territory, which is why the pace accelerates rather than crawls (from one tile: 2, 4, 8, 15, 23, 37
tiles at the end of the first six steps; from the opening position: 55, 80, 118, 175, 255, 318).

## The budgets, derived against 16 to 20 steps

The opening position is D-001's measurement (40 tiles, 222 population, gold upkeep 23, surplus
**+16 / +47 / +81** a step at low / medium / high). Against a 16-to-20-step match:

These do not rest on the pace table: they come from D-001's measured opening position, which is why the
corrected table leaves them where they are. Restated against it so the arithmetic is visible:

- **T-009 (buildings): a first building at no more than 30 gold, and buildings at 30 to 120.** At the
  medium level the first is affordable in step 1 (47 a step) and at the low level in step 2 (32 by then);
  a player buying three to five across a match spends 90 to 600, which is a fraction of what it earns
  and enough to be a real choice. The 40-gold figure revision 1 gave T-009 is lowered to 30, because
  inside 16 to 20 steps a 40-gold first building eats a whole early step at the low level.
- **T-012 (land units): 25 to 50 gold a unit, and a first army of four at 100 to 200 gold.** At the
  medium level four units at 25 are affordable by **step 3** and at 50 by **step 5**; at the low level
  four at 25 by **step 7**. Either way the first army is inside the first third of the match, which is
  what "early enough to matter" has to mean when the whole match is 16 steps.
- **The tension is the point.** Expansion, buildings and units all draw on one purse, and the pace table
  shows expansion compounds while buildings do not. A player who builds first and expands second loses
  the map race; a player who expands and never builds has no army when the borders meet. That is the
  decision the owner's model asks the player to make each step, and these prices are set so it is a
  decision rather than a formality.
- **The low level is a real but poorer game**, and this record says so rather than hiding it: at +16 a
  step it reaches four units at step 7 against the medium level's step 3, so a low-tax player is
  choosing stability now for a slower army. If the owner wants the low level to be viable defensively
  as well, the lever is D-002's rates or these unit prices, and that is a balance pass, not this task.

## What food does

Food is not the constraint on the opening position (57 a step against 23 upkeep) and has no second use
until T-010's supply system gives it one. T-010 inherits that headroom and this record does not
pre-empt it.
