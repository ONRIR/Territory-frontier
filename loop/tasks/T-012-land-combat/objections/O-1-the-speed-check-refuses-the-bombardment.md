# O-1 - The speed check refuses the bombardment D-006 was written for

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-007 puts "the distance exceeds the type's speed" in the `move` refusal list before the
destination is classified, and then says a move onto another nation's tile at distance greater than 1 is
a bombardment the type's range must cover. The two rules together make a bombardment impossible for the
unit the rule exists for: D-001 gives artillery speed 1 and range 3, so every artillery move of 2 or 3
hexes fails the speed check and is refused before range is ever read. D-006 says the bombardment is what
"artillery's role in 4.1 describes", so the record's own purpose cannot be reached in code.

Evidence: D-001's table, artillery row: cost 45, attack 12, defence 3, speed 1, range 3. D-007's `move`
refusal order: "... the distance exceeds the type's speed; the destination is unowned land ...; the
destination is water", followed by "at distance greater than 1 it is a bombardment and the type's range
must cover the distance, otherwise the move is refused", and its own justification, "Distance is checked
against speed before range, so an artillery that cannot reach is refused rather than silently firing at
range 1". D-006: "Making long range a way to hurt without taking is what artillery's role in 4.1
describes". Under those two rules the only type that can ever bombard is recon (speed 3, range 4, at
distance 2 or 3); artillery can move one hex and fire at one hex, and tanks and special forces (speed 2,
range 1) can never bombard at all.

Proposed fix: classify the destination first, then apply the limit that governs that move. A move onto
the player's own tile, or onto any tile at distance 1, is limited by the type's speed; a move onto
another nation's tile at distance greater than 1 is limited by range alone (range >= distance, speed
irrelevant), and the record says plainly that a type whose range is 1 can never bombard. Add three
assertions: artillery at distance 2 with range 3 resolves as a bombardment and the tile's owner does not
change; artillery at distance 4 is refused with a reason; infantry at distance 2 is refused.

## Architect response

Accepted, and the record is rewritten rather than patched. D-007's `move` now classifies the destination
before anything limits the move, and the limit follows from the destination: the player's own tile is
limited by speed and joins the stack; another nation's tile at distance 1 is limited by speed and is an
attack; another nation's tile beyond one hex is limited by **range alone**, speed irrelevant, and is a
bombardment; water is refused; unowned land is refused because taking it is `expand`'s job. D-007 states
that a type whose range is 1 can never bombard, and it names artillery as the case the rule exists for -
speed 1, range 3, cannot walk two hexes and can shell two hexes. The justification sentence that carried
the defect ("Distance is checked against speed before range") is replaced by the reason the new order is
right: speed is how far a unit walks, range is how far it shoots.

The three assertions you asked for are in the plan's test section: artillery at distance 2 with range 3
resolves as a bombardment and the tile's owner does not change, artillery at distance 4 is refused, and
infantry at distance 2 is refused.

Resolved in round 1: D-007 revision 2 classifies the destination before anything limits the move, with a table whose third row is another nation's tile beyond one hex, limited by range alone with speed irrelevant, and it states that a type whose range is 1 can never bombard and names artillery as the case the rule exists for. plan.md's test section carries the three assertions: artillery at distance 2 bombards and the owner does not change, artillery at distance 4 is refused, infantry at distance 2 is refused. Verified by reading D-007 and plan.md at the reviewed tree.
