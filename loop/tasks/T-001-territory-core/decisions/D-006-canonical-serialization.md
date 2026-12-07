# D-006 - serializeState: the canonical byte form

Status: ACCEPTED - T-001-territory-core reached DONE at candidate 1efb98ab, gate PASS (pass=55 fail=0, `loop/tasks/T-001-territory-core/gate/gate-r3-main.log`)
Decided by: architect

Reason: A12 says "byte-identical state", which is only meaningful against a defined byte
sequence. `JSON.stringify` over a `Map` is not that: key order follows insertion order, which
follows generation order, so two logically identical runs can differ and a real difference can
hide behind ordering.

`serializeState({ map, ownership, ledger })` produces one string:

    map:<width>x<height>:<seed>
    tile:<q>,<r>:<terrain>:<population>:<resource>:<ownerIdOrDash>     for every tile,
                                                                      ascending by q, then r
    player:<playerId>:<balance>                                        ascending by playerId
    start:<playerId>:<q>,<r>                                           ascending by playerId

No whitespace, no floats, no clock, no `Map` iteration order relied on: every collection is
sorted by its key before it is written, and a missing value is a literal dash rather than an
omitted field.

Alternatives considered: `JSON.stringify` with a replacer (still inherits object key order and
hides absent-versus-empty); a hash only (a mismatch tells you nothing about where).

Consequences: the format is a debugging and diffing surface as well as a test fixture, so
changing it is a visible change to the test rather than a silent one.
