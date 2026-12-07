# D-001 - The twelve types, what each produces, and the six that wait

**Decision.** The design document's section 7.2 lists twelve buildings with a purpose each. This record
is the table the code exports and the A3 test reads: what a type produces today, at what rate per level,
and - for the six whose effect belongs to a system that does not exist yet - the sentence saying so.

```json
{
  "city":            { "purpose": "population and army capacity", "produces": "gold",     "rate": 3, "upkeep": 2, "waits": null },
  "factory":         { "purpose": "manufacturing equipment",     "produces": "minerals", "rate": 2, "upkeep": 3, "waits": null },
  "iron-mine":       { "purpose": "iron production",             "produces": "iron",     "rate": 2, "upkeep": 2, "waits": null },
  "oil-refinery":    { "purpose": "fuel production",             "produces": "oil",      "rate": 1, "upkeep": 3, "waits": null },
  "power-plant":     { "purpose": "electricity production",      "produces": "energy",   "rate": 3, "upkeep": 2, "waits": null },
  "harbour":         { "purpose": "trade and ships",             "produces": null,       "rate": 0, "upkeep": 3, "waits": "T-012's fleets" },
  "rail-station":    { "purpose": "land transport",              "produces": null,       "rate": 0, "upkeep": 2, "waits": "the transport system" },
  "airport":         { "purpose": "aircraft operations",         "produces": null,       "rate": 0, "upkeep": 4, "waits": "T-012's aircraft" },
  "research-centre": { "purpose": "unlocking technology",        "produces": "research", "rate": 2, "upkeep": 3, "waits": null },
  "warehouse":       { "purpose": "storing resources",           "produces": null,       "rate": 0, "upkeep": 1, "waits": "T-010's storage" },
  "trade-centre":    { "purpose": "facilitating exchange",       "produces": null,       "rate": 0, "upkeep": 2, "waits": "the trade system" },
  "command-centre":  { "purpose": "managing forces",             "produces": null,       "rate": 0, "upkeep": 3, "waits": "T-012's forces" }
}
```

**Production is linear in the level.** A building of type `t` at level `L` adds `rate(t) * L` of its
resource to the nation's yield. The document's level table (7.3) gives level 3 "more capacity" and level
5 "advanced production", and neither has a system to land in yet: capacity is T-010's storage and T-012's
army, and advanced production would need a second rate curve nobody has measured. So every level is the
same rate one step higher, and this record says so rather than inventing a curve. When storage or
capacity arrives, its task extends this table with a `capacity` row and says what changed.

**The six that wait, each with its own reason.** A harbour's trade and ships, an airport's aircraft, a
rail station's transport, a warehouse's storage, a trade centre's exchange and a command centre's forces
are all systems that do not exist. Each produces **nothing** today - not a placeholder, not a small
number, zero - and each row carries the task or system it waits for. The A3 test asserts their
production is exactly zero rather than skipping them, so a later task that gives one an effect breaks
that test and has to say so in its own record.

**No type produces food or uranium.** The document's twelve purposes give no building either resource:
food comes from the land (T-008's D-001: the fertile terrains feed it) and uranium from mountains at
resource 9 or above. A building that produced them would be a second source for a resource the map
already decides, so none does, and this record says it rather than leaving a reader to notice the two
gaps.

**Why the factory produces minerals.** Section 7.2 gives the factory "manufacturing equipment" and gives
the iron mine "iron production", so iron is the mine's. What a factory turns out is equipment, and the
resource for built goods in T-008's table is minerals - the development resource. A factory producing
iron would be a second home for the mine's row, which is the failure this codebase has already paid for
twice.

**Why the city produces gold.** Section 7.2 gives it "population and army capacity". Population is the
tiles' stock (T-008's D-003: summed from the map, no counter), so a city cannot add to it without
reopening that decision, and army capacity is T-012's. What a city can honestly do today is widen the
tax base it administers, so it produces gold at three a level - the only type whose production is gold -
and this record says plainly that its two documented effects arrive with T-012.

**The city's gold is flat and independent of the tax level.** It is three gold a level whatever the tax
level is: the tax rate multiplies the *population* a nation's tiles carry (T-008's D-002), and a city is
not population, it is administration. So a player on the low tax level still gets the city's full three,
which is what makes a city worth building when the tax rate is low and the land is poor.

**Upkeep per level, per type.** Every building costs gold to run (section 12.1: every facility has a
build cost and a maintenance cost), `upkeep(t) * L` a step at level `L`. The six that produce nothing
still cost upkeep: an idle harbour still has a crew, and it is the reason not to build one before its
system exists.
