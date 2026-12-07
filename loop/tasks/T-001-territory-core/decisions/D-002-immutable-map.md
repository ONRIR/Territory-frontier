# D-002 - The map is immutable after generation; ownership is separate

Status: ACCEPTED - T-001-territory-core reached DONE at candidate 1efb98ab, gate PASS (pass=55 fail=0, `loop/tasks/T-001-territory-core/gate/gate-r3-main.log`)
Decided by: architect

Reason: The determinism requirement (A12) and the replay engine in the design (section 14)
both want the map to be a pure function of its seed. If ownership lived on the tile, a replay
would have to store or replay every tile mutation. Keeping `{terrain, population, resource}`
frozen and putting `owner` in a separate structure means a replay is "regenerate from seed,
then replay the ownership and balance events", and the map can be regenerated on a client from
a seed alone.

Alternatives considered: owner as a field on the tile (simpler to read, but the map stops being
regenerable and a client has to trust a full map payload).

Consequences: two structures to pass around instead of one, and a lookup through `Ownership`
where a tile field would do. The renderer reads both; that is a small cost for a replayable
model.

### What the owner field means

The design (section 3) gives three kinds of control over a region: military occupation,
political control by agreement or vassalage, and economic control of resource or facility
rights inside a region someone else holds. `ownerOf(tile)` is **military control**, and only
that. Political and economic control will be separate structures keyed by the same `"q,r"`
key, so adding them changes no call site in T-001 and does not redefine ownership.
