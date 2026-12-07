# D-005 - The match length, the step, and the budget T-009 and T-012 inherit

Added in the code round on Main's instruction (2026-12-07, 09:59 EET): the balance target comes from
the design document, not from a figure this task picks, and the tasks that price buildings and units
inherit it instead of inventing their own.

**The target, and where it is written.** The design document puts a quick match at about 25 minutes:

- section 12.5, its starting-numbers table, last row: `أقصى مدة مباراة سريعة | 25 دقيقة مستهدفة` -
  "longest quick-match duration: 25 minutes targeted" (line 1703 of `docs/design/game-design.md`);
- section 11, the Classic Battle Royale mode: the badge reads `15–25 دقيقة مستهدفًا`, "15-25 minutes
  targeted" (line 1588), which is the same figure as a band: a short match runs 15, a long one 25.

(Main's message called this section 17; section 17 is the roadmap. The 25 minutes is 12.5's line, and
11's badge is the range around it. Both are cited above so the source is the document's own line.)

**The step, which the document does not fix.** A match is a number of steps only once a step has a
length, and the document gives the match length, not the step's. The step is therefore a stated design
value here: **a step is 30 seconds of real time**, so a 25-minute match is **50 steps** and the short
end of the band is 30. T-011's engine counts steps and nothing in it may assume a step is a second
(Main's constraint when RUN-002 was approved), so this number lives in a record rather than in a
constant the engine reads.

**What the opening position can afford, step by step.** From D-001's measurement of the demo map's p1
(40 tiles, 222 population, gold upkeep 23) at D-002's rates:

| Tax level | Gold a step | Over 50 steps | First 40-gold building |
|---|---:|---:|---|
| low | +16 | +800 | step 3 |
| medium | +47 | +2,350 | step 1 |
| high | +81 | +4,050 | step 1 |

So the opening position is playable on all three levels: a player who wants stability takes the low
level and waits two steps for the first building, a player who wants to build takes the medium level
and can build immediately, and the high level buys speed at fifteen points of stability. Over a whole
match the difference between the levels is 800 against 4,050 gold, which is the trade section 7.4
describes rather than a rounding.

**The split, and the two budgets that follow from it.** A match's income has to cover buildings, an
army, expansion and the upkeep of what is already held. The record proposes the split rather than
leaving it to each task: **about half of the surplus to buildings, about a third to units, the rest to
expansion and reserve.**

- **T-009 (buildings):** a building costs **40 to 150 gold**, and the **first building costs no more
  than 40** - which D-001 already asked for and the table above shows the medium level meets in its
  first step. Half of the medium level's 2,350 is 1,175, which is eight to twelve buildings across a
  match at those prices, and a building programme that has to choose between them rather than buy
  everything.
- **T-012 (land units):** a land unit costs **40 to 80 gold**. A first real army of four units is
  160 to 320 gold: the medium level's surplus covers it in four to seven steps on its own, or by about
  step 15 once buildings are taking half. So **the first real army should be possible by step 7 to 15
  at the medium level and by step 10 to 20 at the low level**, and T-012's prices should keep it there.
  An army fielded earlier than that has to have skipped its buildings, which is a choice rather than a
  shortcut.

**Why this does not need the rates changed.** D-002's rates already sit inside the target: at the
medium level the opening position earns 2,350 gold over a 50-step match, which is the scale the two
budgets above need, and the low level's 800 is a real but constrained game rather than a broken one.
Had the numbers come out at, say, 200 over a match, the rates would have had to move; they did not.

**What the food side says.** Food is not the constraint on the opening position: 57 food a step against
23 upkeep, and food has no second use until T-010's supply system gives it one. That is T-010's budget
to spend, and this record notes it rather than pre-empting it.

**Growth is the loop.** Expanding doubles a nation's yield while its upkeep does not double (D-001: 40
tiles and 222 people cost 23, 80 tiles and 444 people cost 45), so a nation that expands compounds its
surplus. That is the acceleration a 25-minute match needs, and it is why the first-building budget can
be small without the match stalling.
