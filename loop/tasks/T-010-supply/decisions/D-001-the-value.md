# D-001 - The supply value: an integer percentage, 10 to 100

**Decision.** A tile's supply for a nation is an integer percentage:

```
supply(tile) = clamp(100 - 4 * distance, 10, 100)
distance     = the fewest steps through tiles the nation owns from any supply source to the tile
```

A tile carrying a source has distance 0 and therefore 100. Each step through the nation's own land costs
4. The floor is 10, so the reach is 22 steps: at 22 the value is 12, at 23 the formula gives 8 and the
floor holds it at 10.

**Why a percentage and not a multiplier.** Section 4.2's formula is `P = B x T x S x E` with S the supply
factor. An integer percentage lets T-012 do integer arithmetic (multiply by S, divide by 100) and keeps
the repository's "integers only" rule intact; a float multiplier would put the first non-integer into the
combat formula.

**Why 4 a step.** The default map is 24x18 (`src/ui/screen.mjs`), 432 tiles and 400 of them land at seed 7, so a nation's
territory spans roughly 20 to 30 steps corner to corner. At 4 a step a source reaches 22 steps - most of a nation's own land, and not all
of it, which is what makes a second warehouse worth building. At 2 a step one warehouse would cover
everything and the network would stop being a decision; at 8 a step a force would be at the floor two
steps from home and supply would dominate every engagement.

**Why the floor is 10 and not 0.** Section 12.4 asks that isolation cost something without being a death
sentence. A tenth of a force's power is a real penalty that still leaves a fight possible; zero would
delete the force, and a player who lost a single warehouse would lose the war in one step.

**Why distance is steps, not tiles of area or straight-line length.** Steps is what a hex grid gives for
free (`hex.mjs`'s neighbours), it is an integer, and it is the unit the rest of the model uses. D-004 says
why the walk goes through owned land rather than measuring straight lines.

## Revision 2 - where the floor lives

The floor is enforced in exactly one place: the value a tile starts with before any source is
considered. A tile the walk reaches with less than the floor keeps the floor, and a tile no source can
reach at all keeps it too, so isolation and distance past the reach give the same number by the same
line rather than by two clamps that could drift apart. The first draft clamped in both places; the
second clamp was dead code, and a mutation that removed only it left every test green, which is how it
was found.

What the tests pin, and the mutation that shows each pin is live:

| Mutation | What fails |
|---|---|
| `STEP` 4 to 5 | A2: 22 steps stops being 12 |
| the walk's ownership filter deleted (a crow-flies distance) | A2: the cut-off tile stops being the floor |
| the floor's starting value set to 0 | A2 twice: the cut-off tile and the bare nation |
| the ownership refusal replaced by `if (false)` | A1: an unowned tile gets a number |
| `free = 0` (no level reach) | O-1: level 3 stops holding full value for two steps |
| `SOURCE_TYPES` widened to all twelve | A2: a city becomes a source |
| a second export added to the module | A3: the export list stops being exactly `['supplyAt']` |
