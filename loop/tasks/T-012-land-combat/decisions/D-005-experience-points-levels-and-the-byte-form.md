# D-005 - Experience: points, levels, factors, and the byte form's new field

Status: decided. Rev 1, 2026-12-07.

## Context

Section 4.3 shows five experience levels at 0, 25, 50, 75 and 100 per cent and calls the chart "a
visualisation, not data from an existing release", and section 12.2 says experience must not grant an
exaggerated edge. A5 requires a unit to gain a level at the document's thresholds, never past five, and
the level to be in the byte form. T-011's D-005 said T-012 owns what a unit is.

## Decision

- A unit record carries integer `points` from 0 to 100.
- The level is `1 + min(4, floor(points / 25))`, so 0 to 24 is level 1, 25 to 49 level 2, 50 to 74
  level 3, 75 to 99 level 4, 100 level 5. The document's four boundaries are exactly the level changes.
- The factor is `E = 100, 110, 120, 135, 150` per cent for levels 1 to 5.
- A won fight gives every surviving record of the winner +25 points, capped at 100. Nothing else grants
  points in this task.
- The byte form gains two fields: `unit:<player>:<q>,<r>:<type>:<count>:<points>:<level>`. The level is
  written by the serialiser from the points on the same line, so the byte form carries it as A5 requires,
  while the points stay the only stored fact. The parser refuses a line whose level contradicts its points
  (`malformed:`, naming both), so the two cannot disagree and a hand-edited state cannot smuggle a level
  its points do not earn.

## Why

- **The document's thresholds are the level boundaries, not a rounding of them.** A5 says "at the
  document's thresholds"; using 25/50/75/100 as the changes makes that literal.
- **Limited rewards.** 1.5x at level 5 is the smallest top factor that is still worth four won fights,
  and it is deliberately below terrain's worst swing (2.6x) and supply's (4x at the floor of 25, 3.8x in
  the fight D-008 works): experience is a bonus, never a substitute for position or logistics. That is
  12.2's "not exaggerated".
- **+25 per win means four wins to level 5**, so a unit has to survive a campaign, and the reward is
  tied to the thing the game wants to encourage.
- **The level is derived and also written.** One fact, one place: the points. The serialiser writes the
  level it computes from them beside them, which is what A5 asks for, and the parser refuses a line whose
  level is not the one its points earn. A derived field written down and checked on the way in is not a
  second source of truth; it is the first one made visible.
- **The points field is the form's only change.** T-011's D-005 left "what a unit is" to this task; this
  is that, stated once, and the duplicate-key rule and sort order are unchanged.

## Consequences

`experienceLevel(points)` and `experienceFactor(points)` in `army.mjs`, pure and total. A5 asserts the
four boundaries, the cap, and that two states differing only in a unit's points differ in their bytes.

## Clarification, 2026-12-07 (T-013 plan round, R-1's note 2)

R-1 noted that `parseUnitLine` has no caller in a load path, and this record's wording implies one. It
does not have one: no task in RUN-002 has save or load, so there is nothing that reads a state back from
bytes yet.

What the parser is, then: the enforcer of the property above - one record per tile and type, the level
derived from the points and refused when it disagrees, the fields in their stated order. It is tested
directly against the serialiser, and the round-trip is a property of those two functions rather than of a
loader that does not exist. The task that adds save and load is the one that will call it, and this
record names that as the caller rather than claiming one today.
