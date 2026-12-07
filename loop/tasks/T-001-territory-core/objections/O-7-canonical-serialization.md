# O-7 - A12 needs a named canonical serialization

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: A12 requires "byte-identical state" from the same seed and command sequence. The plan says the determinism test compares "identical serialized state" but never defines the serializer. With a `Map` keyed by `"q,r"` strings and insertion order that depends on generation order, `JSON.stringify` is not a canonical form: it can differ between two runs that are logically identical, and it can hide a real difference behind key ordering. "Byte-identical" is only meaningful against a defined byte sequence.
Evidence: acceptance.md A12. plan.md test plan: determinism.test.mjs "produces identical serialized state"; no serializer is named in the plan or in D-001/D-002.
Proposed fix: Define `serialize(state)` in the plan: tiles emitted in ascending `q` then `r` order, integers only, no floating point, no clock, no `Map` iteration order relied on. Test A12 against that function, and assert a one-step difference produces a different string.

## Architect response
(written by the Architect - do not edit it)
