# O-2 - The owner's decision gives T-011 the map-control check and the plan never mentions it

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: `docs/design/decisions.md` D-004, which is the owner's own rule, says the engine has to be able to answer "does one nation own every tile that has an owner" at any step and that T-011's step engine owns the check, while T-011's plan, its six decisions and its test plan contain no such predicate, no test for it and no statement that it is deferred or where it lands.

Evidence: `docs/design/decisions.md` D-004, "What that means for the build": "The win condition is map control, so the engine has to be able to answer 'does one nation own every tile that has an owner' at any step, and a surrender or a peace vote is a command rather than a timer. Neither command is modelled yet: T-011's step engine owns the check, and the commands land with the screen that offers them." T-008's D-005 revision 3 repeats the assignment: "It is not modelled yet: T-011's step engine owns the map-control check". A search of `loop/tasks/T-011-step-engine/plan.md`, `task.md` and every `decisions/*.md` for "control", "win" and "match ends" finds nothing. So the two records that assign the check point at this task, and this task would ship without it; every later task (T-012's conquest, T-013's AI, T-014's screen) will read those records and look for the predicate here.

Proposed fix: add the check to the plan as a pure derived predicate - for example `mapController({ map, ownership })` returning the playerId that owns every owned tile, or `null` when two nations own tiles or nothing is owned - in `simulation.mjs` or a small `match.mjs`, with D-001 stating that it is derived and therefore stored neither in the state nor in the byte form (which keeps A4 and every existing byte comparison untouched), and a test: one nation owning every owned tile answers that nation, two nations answer `null`, and unowned tiles do not change the answer. If the intent is to defer it, then say so in a decision record, name the task that takes it, and correct `docs/design/decisions.md` D-004 and T-008's D-005 so no record points at a task that does not do the work.

## Architect response
