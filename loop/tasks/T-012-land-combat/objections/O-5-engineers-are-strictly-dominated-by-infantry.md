# O-5 - Engineers cost more than infantry and are worse at everything, and D-001 says no such type exists

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-001 claims "No unit is free and none is a strictly better buy. Every type is the cheapest or best
at exactly one thing." Its own table refutes that for engineers: 30 gold, attack 2, defence 6, speed 1,
range 1, supply draw 1, upkeep 1, against infantry's 25 gold, attack 6, defence 8, speed 1, range 1, supply
draw 1, upkeep 1. Engineers are five gold dearer and worse on both combat attributes with every other
attribute equal, so infantry strictly dominate them, and the one thing engineers are for, fortifications,
does not exist in this build. D-001 names recon's wider vision and anti-air's aircraft as jobs that cannot
be done yet; it does not name engineers, so the record tells a reader the table has no dead entries when it
has one.

Evidence: D-001's table rows, `| engineers | 30 | 2 | 6 | 1 | 1 | 1 | 1 | fortifications |` and
`| infantry | 25 | 6 | 8 | 1 | 1 | 1 | 1 | land control, cheap |`, with the claim above them and the
"Two types cannot do their named job yet" paragraph naming only recon and anti-air. The design document 4.1
gives engineers the role بناء التحصينات (building fortifications), and `src/core/` has no fortification
system.

Proposed fix: either name engineers in the "cannot do their named job yet" paragraph, which makes the table
honest, or give them a reason to exist at 30 gold by making them the best at holding ground (defence 10,
above anti-air's 9, so the type that builds defences is the one that holds a tile). Either way add a test
that walks the eight rows and fails when one row is at least as good on every attribute and better on one,
with lower better for cost, upkeep and draw.

## Architect response

Accepted, both halves, because the second half was a real hole in D-001 and not only a wording one.

Engineers are now defence 10 - the type that builds defences is the one that holds a tile, above anti-air's
9 and level with tanks, and still 30 gold with attack 2. That removes the domination on the attributes
themselves: at 30 against infantry's 25, engineers are dearer and weaker in attack and stronger in defence,
which is a trade rather than a worse buy.

D-001 also now says what it should have said: the table is raw attributes, and **two types are priced for
their effect on a factor rather than for those attributes** - supply for S (D-004) and engineers for T
(D-003's +10 per engineer on a defended tile). Engineers' attack and defence are deliberately poor because
their job is not in B; a reader comparing columns alone would conclude they are worse infantry, and the
record now says why that reading is wrong.

The test you asked for is in the plan's test section: walk the eight rows and fail when one is at least as
good as another on every attribute - lower better for cost, upkeep and supply draw - and better on one. It
passes on the revised table, and it fails on the old one, which is how I checked that it bites.

Resolved in round 1: D-001 gives engineers defence 10 and states that two types are priced for their effect on a factor rather than their attributes, supply for S and engineers for T, with a domination test in plan.md's test section. Verified by walking the eight rows with my own script: no row is at least as good as another on every attribute with lower better for cost, upkeep and supply draw, and attack plus defence runs 5 to 24.
