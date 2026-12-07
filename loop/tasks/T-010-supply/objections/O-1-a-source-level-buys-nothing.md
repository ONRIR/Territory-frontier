# O-1 - A source's level buys nothing, while T-009 charges for it

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-002 makes a warehouse, a rail station and a harbour full-strength sources at their own tile,
and the value depends only on distance - a source's level never enters the formula. T-009's store records
a level per building and T-009's D-001 scales both a building's production and its upkeep by that level,
so a warehouse upgraded from 1 to 5 costs 245 gold in upgrades and 4 more gold of upkeep a step and
supplies exactly what a level-1 warehouse supplies. The plan does not mention levels at all, so nothing in
either record tells a player or a later task whether that is deliberate.

Evidence: T-009's D-001, "Upkeep per level, per type": `upkeep(t) * L` a step at level `L`, and "the six
that produce nothing still cost upkeep: an idle harbour still has a crew". T-009's D-002 gives the ladder
30, 45, 68, 102, 152 for a base-30 type, so a warehouse taken to level 5 costs 30 + 45 + 68 + 102 = 245
gold. T-010's D-002 gives a warehouse tile supply 100 and says nothing about level, so level 1 and level 5
are identical on the map. The only supply effect a level could have - a longer reach or a higher value -
appears in neither record.

Proposed fix: state in D-002 what a source's level does, and pick one: either the source's value or its reach scales with the level (say the reach gains 2 steps per level above the first, or a level-5 source reaches the whole territory), or say plainly that levels buy nothing for the three sources yet, that T-010's storage is the warehouse's levelled effect and this task does not model it, and that T-012 or a later task will decide it - so a reader knows the upgrade path is a trap today rather than a rule.

## Architect response
