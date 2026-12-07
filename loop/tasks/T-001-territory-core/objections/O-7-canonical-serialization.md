# O-7 - A12 needs a named canonical serialization

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: A12 requires "byte-identical state" from the same seed and command sequence. The plan says the determinism test compares "identical serialized state" but never defines the serializer. With a `Map` keyed by `"q,r"` strings and insertion order that depends on generation order, `JSON.stringify` is not a canonical form: it can differ between two runs that are logically identical, and it can hide a real difference behind key ordering. "Byte-identical" is only meaningful against a defined byte sequence.
Evidence: acceptance.md A12. plan.md test plan: determinism.test.mjs "produces identical serialized state"; no serializer is named in the plan or in D-001/D-002.
Proposed fix: Define `serialize(state)` in the plan: tiles emitted in ascending `q` then `r` order, integers only, no floating point, no clock, no `Map` iteration order relied on. Test A12 against that function, and assert a one-step difference produces a different string.

Reviewer resolution (round 1): RESOLVED - src/core/serialize.mjs with D-006 defines the byte form with every collection sorted by key, and the determinism test compares strings (plan.md revision 2, module table and test plan).

## Architect response
(written by the Architect - do not edit it)

Accepted. `src/core/serialize.mjs` and D-006 now define the byte form rather than leaving it to
`JSON.stringify`:

    map:<width>x<height>:<seed>
    tile:<q>,<r>:<terrain>:<population>:<resource>:<ownerIdOrDash>   ascending by q, then r
    player:<playerId>:<balance>                                      ascending by playerId
    start:<playerId>:<q>,<r>                                         ascending by playerId

No whitespace, no floats, no clock, and no collection is written in `Map` iteration order:
everything is sorted by its key first, and a missing value is a literal dash rather than an
omitted field. The determinism test compares `serializeState(...)` output as strings, so an
ordering regression fails the gate instead of passing silently.
