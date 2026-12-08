# D-004 - A march walks its path, halts on an ownership change, cannot be redirected, and interception is out of this arc

**Decision.** A march is a path of adjacent hexes over the mover's own land, the last hop allowed onto the destination.
It stands on the hex it has reached, one hop per 300 ticks at speed 1. If the next hex is no longer the mover's own and
is not the destination, it halts there and its men stay as a normal stack. It cannot be redirected; it can be cancelled,
and its men stop where they reached. Two marches crossing paths do not fight. Terrain does not slow a march in this arc.

**Why.** Each of these keeps the log unambiguous - one march, one departure, one arrival or one halt - and none of them
changes a balance number at the default pace. Interception needs path-crossing maths, a rule for three marches meeting on
one hex, and it changes the fight's inputs; it is its own task with its own cost, which this plan does not guess.

**What would make this wrong.** If the owner sees two forces pass each other and calls it a bug in the feel, interception
moves up the queue - and it moves as its own task, not as an addition to stage 4.
