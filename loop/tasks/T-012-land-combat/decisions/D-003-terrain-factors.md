# D-003 - Terrain factors, from the difficulty the map already carries

Status: decided. Rev 1, 2026-12-07.

## Context

T is a factor in the formula and the document does not price it. T-001 already assigns every terrain a
`difficulty` from 1 to 4 (plains 1, forest 2, desert 3, mountains 4, river 2), and that number already
means "how hard this ground is", which is what T has to mean. Inventing a second terrain table would give
the codebase two answers to one question.

## Decision

One derivation from difficulty `d`, symmetric around even ground:

```
defender's T = 100 + 15 x (d - 1)
attacker's T = 100 - 15 x (d - 1)
```

| Terrain | d | Defender T | Attacker T |
|---|---|---|---|
| plains | 1 | 100 | 100 |
| forest | 2 | 115 | 85 |
| river | 2 | 115 | 85 |
| desert | 3 | 130 | 70 |
| mountains | 4 | 145 | 55 |
| water | - | refused | refused |

Engineers on the defending tile add 10 to the defender's T each, capped at 30 - the only place in this
task where a unit's presence changes a factor rather than B. Water is refused as a fight site: land units
do not fight on it, and a refusal is better than a silent 0.

## Why

- **Symmetric around 100.** The pair always multiplies to something that keeps even ground exactly even,
  so plains is the reference fight and every other terrain is a readable swing: mountains make a defender
  2.6x harder to shift before supply or experience are counted.
- **Derived, not transcribed.** A terrain added to T-001 later gets a factor with no second table to
  update, and the test can compute the expected value from `TERRAINS` rather than from a copy.
- **The attacker pays as much as the defender gains.** That is what makes terrain a reason to choose
  where to fight, which is what section 12.2's "defences are strong but can be out-planned" describes.
- **The engineer cap.** 30 is three engineers; uncapped, a stack of engineers would make a tile
  untakeable and section 12.2 says defences must be takeable with planning.

## Consequences

`terrainFactor(d, role)` in `combat.mjs`, pure and total: `role` is `"attacker"` or `"defender"`. A2's
terrain assertion moves T up for the defender and asserts P moves with it while B, S and E are held.
