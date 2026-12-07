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
- The byte form gains one field: `unit:<player>:<q>,<r>:<type>:<count>:<points>`. The level itself is
  **not** stored, because it is a function of points and storing both would let them disagree.

## Why

- **The document's thresholds are the level boundaries, not a rounding of them.** A5 says "at the
  document's thresholds"; using 25/50/75/100 as the changes makes that literal.
- **Limited rewards.** 1.5x at level 5 is the smallest top factor that is still worth four won fights,
  and it is deliberately below terrain's worst swing (2.6x) and supply's (9.4x): experience is a bonus,
  never a substitute for position or logistics. That is 12.2's "not exaggerated".
- **+25 per win means four wins to level 5**, so a unit has to survive a campaign, and the reward is
  tied to the thing the game wants to encourage.
- **The level is derived, never stored.** One fact, one place. The byte form carries the points; the
  level is computed where it is needed, so a state cannot hold a level its points contradict.
- **The points field is the form's only change.** T-011's D-005 left "what a unit is" to this task; this
  is that, stated once, and the duplicate-key rule and sort order are unchanged.

## Consequences

`experienceLevel(points)` and `experienceFactor(points)` in `army.mjs`, pure and total. A5 asserts the
four boundaries, the cap, and that two states differing only in a unit's points differ in their bytes.
