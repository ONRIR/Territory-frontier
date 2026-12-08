# D-002 - RUN-003 is void, and the deferral ends here

**Status:** proposed by the Architect, for the reviewer and Main. **Date:** 2026-12-08.

## The record as it stood

T-014's D-009 deferred siege and attrition to "a RUN-003". No `loop/runs/RUN-003` exists; the loop is in RUN-002. The owner ruled
on 2026-12-07 at 20:31 that RUN-003 is void and that the work is this task's. docs/design/audit-2026-12-07-reviewer.md raised the
same thing as P1: the rule had two homes and neither existed.

## The decision

T-018 owns siege and attrition, states them in D-001 with numbers, and hands nothing on. The acceptance criterion A5 asks that the
record say this, so it is said here and in the plan: **RUN-003 is void, and there is no deferral left in the tree that names it.**
The plan's section 3 puts the rule in `src/core/attrition.mjs` with one call site, so a later task cannot inherit an
implementation in one module and a description in another.

## Why it is a decision and not a note

Because the alternative has already happened once in this repo: a rule assigned to a run that does not exist read, in two records,
as work in flight. A future reader who finds "siege and attrition" in D-009's words has to be able to find the rule, the numbers
and the test, and this record is the pointer.
