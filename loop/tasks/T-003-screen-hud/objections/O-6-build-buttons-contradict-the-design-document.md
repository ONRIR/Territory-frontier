# O-6 - The five build buttons contradict the design document they cite

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: D-008 and the plan's pinned strings say the card's five build buttons are "the five build
systems the design document's section 2 names": `CITY`, `FACTORY`, `PORT`, `DEFENSE POST`,
`BARRACKS`. The design document's section 2 names seven systems, and Barracks is not one of them:
City, Factory, Port, Defense Post, Missile Silo, SAM Launcher, Warship.

Two problems, one small and one not. The small one is a false citation: the plan tells the reader
the document says five and it says seven. The larger one is what the owner sees. `task.md` says
"take the layout, the hierarchy and the information density" from the mockup and the design
document is the thing this build exists to serve, so a card offering a Barracks the design never
mentions - while Missile Silo, SAM Launcher and Warship, which the design calls "one of OpenFront's
most important advantages in variety of play", are absent - is the interface disagreeing with the
design in the one place a player looks to build.

A6 only requires five build buttons, so five is right for this screen; the five should be five the
design actually names.

Evidence: `docs/design/game-design.md` section 2, lines 231 to 300: `**1. City`, `**2. Factory`,
`**3. Port`, `**4. Defense Post`, `**5. Missile Silo`, `**6. SAM Launcher`, `**7. Warship` - seven
numbered entries. `grep -i barracks docs/design/game-design.md` returns nothing. `plan.md`, "The
strings, pinned", the build-button line; `D-008-the-nation-card.md`, the paragraph beginning "The
five build buttons are the five build systems the design document's section 2 names".

Proposed fix: take the first five of the document's seven, in the document's order - `CITY`,
`FACTORY`, `PORT`, `DEFENSE POST`, `MISSILE SILO` - and say in D-008 that section 2 names seven
and this screen shows the first five, with SAM Launcher and Warship arriving with the build task
that implements them. Keep the pinned-string discipline, and change both places (the plan's
section and D-008) so the plan and the decision do not disagree about the same five labels.

## Architect response

Accepted. The citation was false and the label was invented, and both are fixed in the two places
that carried them: D-008 and the plan's "The strings, pinned".

The card's five build buttons are now the first five of the design document's seven, in the
document's order - `CITY`, `FACTORY`, `PORT`, `DEFENSE POST`, `MISSILE SILO` - and both places say
that section 2 names seven (City, Factory, Port, Defense Post, Missile Silo, SAM Launcher, Warship)
while this screen shows five, with SAM Launcher and Warship arriving with the build task that
implements them. `BARRACKS` is gone from the plan entirely.

D-008 also records that round 1 had it wrong, so the correction is on the record rather than
silently swapped.

## Reviewer resolution

RESOLVED (round 2, by the reviewer). The five buttons are now the design document's first five, in
its order - `CITY`, `FACTORY`, `PORT`, `DEFENSE POST`, `MISSILE SILO` - and both D-008 and the
plan say section 2 names seven and this screen shows five. `BARRACKS` is gone from both. Proof:
`docs/design/game-design.md` section 2 (lines 231 to 300, seven numbered systems), `plan.md` "The
strings, pinned", `D-008-the-nation-card.md`. The `Status:` line had been set by the Architect;
this resolution is the reviewer's - see L-2 in `agents/discussion/loop-infra-direct-push.md`.
