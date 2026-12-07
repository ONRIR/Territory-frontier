# D-002 - The sources, and the two the document names that do not exist

**Decision.** The supply sources are the three of T-009's twelve that the design document's section 7.5
names as infrastructure and that the code actually has: the **warehouse** (storage), the **rail station**
(rail) and the **harbour** (port). All three are full-strength sources today: a tile carrying any of them
is distance 0.

**What the document names and the code does not have.** Section 7.5 lists five things that affect supply -
roads, rail, ports, warehouses and supply bases. Of those:

- **rail, ports and warehouses** exist as T-009's rail station, harbour and warehouse, and are the three
  sources above;
- **roads** do not exist as a building, a tile improvement or anything else, and T-010's scope says this
  task does not invent a source type;
- **supply bases** do not exist either. The twelve types have no such building; the closest thing is the
  command centre, whose stated effect is "managing forces" and whose production is zero until T-012.

So the value accounts for three of the five, and this record says which two it does not and why. A reader
of the number is not left to guess whether roads are in it.

**A nation with no source is at the floor everywhere.** That is not a gap in the model, it is the opening
decision the task exists to create: a warehouse costs 30 gold and T-008's D-005 budget affords one in the
first two steps, so a player who wants to fight builds supply before it builds an army. The alternative -
making every nation's start tile a free source - would be inventing a source type the document does not
have, and it would make the whole network optional.

**All three sources are equal today.** A warehouse, a rail station and a harbour all give 100 at their
own tile. Section 7.5 treats them as different contributors, and they will be once the transport system
exists (a rail station should carry supply further than a warehouse); today there is no transport system,
so a difference between them would be a number with nothing behind it. The record says so, and the task
that adds transport changes this table and says what changed.

## Revision 2 - the first screen, and the warehouse's own row

**What a new nation sees on its first step.** Every tile at the floor, because it owns no source. That
is the model working, not a broken screen, and it is worth saying before T-014 draws it: the first
screen shows 10 everywhere, the player builds a warehouse for 30 gold - affordable at step 1 on
medium tax and step 2 on low, per T-008's D-005 - and the number climbs. A screen that shows 10 and
gives no hint why is the failure to avoid; the value being honest about it is not.

**The warehouse already says it waits for this.** T-009's `BUILDING_TABLE` row for the warehouse has
`waits: "T-010's storage"`, and this task is the one it was waiting for. What it gains here is not
storage - T-010's scope is a value per tile, not a stock - but standing as a supply source. The row's
wording is T-009's and this record does not change it; a later task that adds storage should read the
row as naming this task's source role.

**A source the nation does not own supplies nothing for it.** The walk and the source list both filter
by the nation's ownership, so a building left on a tile that changes hands stops supplying its old
owner and starts supplying the new one. T-009's D-004 records that what happens to the building itself
on a captured tile is undecided and T-012's; for supply, the value follows the land.
