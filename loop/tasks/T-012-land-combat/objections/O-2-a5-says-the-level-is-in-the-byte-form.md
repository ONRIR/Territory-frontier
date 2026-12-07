# O-2 - A5 says the level is in the byte form and D-005 says it is not stored

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: acceptance A5 requires that "the level is part of the state the byte form carries". D-005 decides
the opposite: the unit line carries points only and the level is computed where it is needed. The design
reason is sound (one fact, one place, no state holding a level its points contradict), but as written the
code round cannot meet A5 literally, and the A5 test the plan proposes passes under either design, so it
cannot tell them apart. A criterion is the requester's text, not mine to reinterpret.

Evidence: `loop/tasks/T-012-land-combat/acceptance.md` lines 30-31: "A unit that wins fights gains a level
at the document's thresholds and never passes level five, and the level is part of the state the byte form
carries." D-005 lines 32-33: "The level is derived, never stored. One fact, one place. The byte form
carries the points; the level is computed where it is needed, so a state cannot hold a level its points
contradict." `docs/design/game-design.md` 4.1 lists مستوى خبرة (experience level) among the eight
attributes every unit has, which is the document line A5 is written from, so the level is unit state in
the document too.

Proposed fix: keep points as the only stored fact and have the serialiser write the level it computes from
them on the same unit line, so the byte form literally carries it and the two cannot disagree:
`unit:<player>:<q>,<r>:<type>:<count>:<points>:<level>`. Then assert in the A5 test that a unit at 100
points serialises with level 5, and that two states whose units differ only in points produce different
bytes. If the Architect prefers points alone, A5's wording has to change, and only the requester can do
that; I will not record the criterion as met while its text says the level is in the byte form.
