# D-001 - Axial hex coordinates with "q,r" string keys

Status: ACCEPTED - T-001-territory-core reached DONE at candidate 1efb98ab, gate PASS (pass=55 fail=0, `loop/tasks/T-001-territory-core/gate/gate-r3-main.log`)
Decided by: architect

Reason: Axial coordinates need two integers and no third redundant one, and every operation
the task needs (neighbours, distance, ring) is a short integer formula on them. A string key
`"q,r"` makes a tile addressable in a `Map` without a hashing helper, prints usefully in a
test failure, and survives JSON round-trips for the determinism test. An array index would be
smaller but would tie the grid to a rectangular allocation and make the offset conversion a
second source of truth.

Alternatives considered: cube coordinates (correct but a third field to keep consistent);
array index (fast, but every neighbour lookup becomes bounds arithmetic in two dimensions and
the map stops being sparse).

Consequences: slightly more memory per tile than an integer index, and a string allocation
per lookup. For the map sizes in the design (thousands of tiles, not millions) that is
irrelevant; if it ever matters, the key function is in one place.
