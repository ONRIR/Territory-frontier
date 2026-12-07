# D-006 - This task owns the frame loop, and it is not deferred again

**The owner's ruling, relayed by Main at 20:38 EET on 2026-12-07.** T-017a owns the per-frame animation loop. A
minimal loop is in its scope because the task's own scope says "per frame" and its renders are what the owner judges.

**Why it is written down.** D-005 said the page's loop arrives with T-017b. That was wrong for this task and Main
ruled it out: T-017b's acceptance and T-023's both exclude the loop today, so pointing the loop at either is a
deferral to a task that excludes the work - which is exactly how T-014's D-009 lost siege and attrition to a RUN-003
that was never registered. D-005's other half stands unchanged: a frame is one tick of a caller-advanced counter and
`bandAt` is a pure function of that counter and the step's diff, so the drawing stays byte-reproducible.

**Consequence.** T-017a gains A7: the border and the front are drawn by a loop that runs in the page, and a frame can
be captured from it. The stills land first - they are what the owner is waiting to see - and the front's motion lands
inside this same task. If the motion turns out to be bigger than this task can carry, the architect stops and asks
Main before opening a new task; the owner names the owner of the work, not the loop.
