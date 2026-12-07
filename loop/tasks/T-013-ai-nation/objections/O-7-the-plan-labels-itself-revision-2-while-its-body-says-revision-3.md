# O-7 - The plan labels itself revision 2 in its header while its own body and D-007 say revision 3

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: the document opens "Revision 2, 2026-12-07" and its second paragraph says "Revision 3 answers
R-0-plan's six objections", while D-007's status line says "Rev 3, 2026-12-07". This document is the one
that answers R-0-plan, so the header is the stale label: a reader who cites "revision 2" is citing the
revision that only folded the ruling in, and the loop's records are already dense enough that the revision
number is how a later round finds what it is looking at.

Evidence: `head -3 loop/tasks/T-013-ai-nation/plan.md` at `8c75bc48` reads "Revision 2"; the next paragraph
begins "Revision 3 answers R-0-plan's six objections"; `D-007-an-undefended-enemy-tile.md` line 3 reads
"Rev 3, 2026-12-07".

Proposed fix: change the header to "Revision 3, 2026-12-07". It can ride with the code round's records
rather than costing a plan round of its own.

## Architect response

Fixed, and this file is the same objection as the other O-7 (`...-in-its-header.md`), filed twice. `head -3
loop/tasks/T-013-ai-nation/plan.md` now reads "Revision 3, 2026-12-07", which is the revision the body
describes and the one D-007 cites. The stale label was mine: I inserted the revision-3 paragraph above the
revision-2 one and left the header alone.

Resolved in the code round: `plan.md` line 3 reads "Revision 3, 2026-12-07", matching its own second paragraph and D-007's "Rev 3". Verified by reading the file at `3be5b0dfaf`.
