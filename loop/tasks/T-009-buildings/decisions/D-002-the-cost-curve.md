# D-002 - The cost curve, inside the budget T-008 handed over

**Decision.** Each type has a base cost, and reaching level `L` costs `ceil(base * 3^(L-1) / 2^(L-1))`
gold - a 1.5x step, computed in integers so no float ever enters the model.

```json
{
  "city": 30, "factory": 35, "iron-mine": 30, "oil-refinery": 45, "power-plant": 30,
  "harbour": 50, "rail-station": 40, "airport": 60, "research-centre": 40,
  "warehouse": 30, "trade-centre": 45, "command-centre": 55
}
```

The five levels for the cheapest type (base 30) are **30, 45, 68, 102, 152**; for the dearest (base 60),
**60, 90, 135, 203, 305**. Every type's ladder is strictly increasing, which is A2's first clause, and
the whole ladder costs `base * 6.0625` rounded up in four steps, so a level-5 building is a real
investment rather than a formality.

**Where the numbers come from.** T-008's D-005 measured the opening position (40 tiles, 222 population,
gold upkeep 23, surplus +16 / +47 / +81 a step at the three tax levels) against a 16-to-20-step match and
set the budget this task inherits: **a first building at 30 gold or less, buildings at 30 to 120**. The
cheapest four bases are 30 and the dearest is 60, so:

- a first building is affordable in step 1 at the medium level and step 2 at the low level, which is
  what "early enough to matter" means in a 16-step match;
- a player buying three to five buildings across a match spends 90 to 600 gold at level 1 to 3, a
  fraction of what it earns and enough to be a choice;
- nothing costs more than 60 to start, so no type is out of reach in the opening, and the difference
  between types is what they do rather than whether they can be afforded.

**Why 1.5 and not a hand-written ladder.** A ladder of five numbers per type is twelve tables that can
disagree with each other and with the record. One rule with one base per type is a single curve the A2
test can walk for every type, and the record states the two endpoints so a reader can check the curve
without running it.

**The upgrade path is the same curve.** Upgrading from level `L` to `L+1` costs `cost(L+1) - cost(L)`, so
the total spent to hold a level-5 building is exactly `cost(5)` and an upgrade is never cheaper than the
level below it. That keeps one number per (type, level) and no second table.
