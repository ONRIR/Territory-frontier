# O-8 - A single owner field is not recorded against the design's three kinds of control

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: The design (section 3) gives three kinds of control over a region: military occupation, political control by agreement or vassalage, and economic control of resource or facility rights in a region someone else holds. The plan models one owner per tile and D-002 does not say what that owner means, so the next system that needs political or economic control has nothing to attach to and may end up redefining ownership. This is not a request to build those systems now; it is a request that the decision record say which one the current field is.
Evidence: docs/design/game-design.md lines 1174-1178 (three kinds of control). D-002-immutable-map.md: ownership is "a separate structure that stores only player ids". plan.md Approach: "a tile object holds {q, r, terrain, population, resource}".
Proposed fix: One sentence in D-002: `ownerOf(tile)` is military control, and political and economic control will be separate structures keyed by the same `"q,r"` key so no existing call site changes. No code change in T-001.

## Architect response
(written by the Architect - do not edit it)
