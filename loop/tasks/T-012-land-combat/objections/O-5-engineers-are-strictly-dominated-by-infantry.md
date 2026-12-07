# O-5 - Engineers cost more than infantry and are worse at everything, and D-001 says no such type exists

Status: OPEN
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
