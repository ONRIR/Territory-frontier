# D-005 - A frame is one tick of a caller-advanced counter, and the band is a pure function of it

**Choice.** A frame is one tick of a frame counter the caller advances. The band's position is a pure function of that
counter and the step's diff - `bandAt({ diff, frame, framesPerStep })`, exported from the drawing module - and A3's
test drives that same exported function frame by frame over a step's diff.

**Refused.** A frame defined by wall-clock time inside the drawing (`Date.now`, `performance.now`,
`requestAnimationFrame` read from the drawing module). The page has no clock today -
`grep -rn 'requestAnimationFrame|setInterval|setTimeout' src demo/` returns nothing at the candidate - and a
wall-clock frame cannot be byte-compared, which would cost the page's byte-identity tests (T-014's and T-017's) their
footing. Also refused: letting the test own the definition of a frame, which is circular - it would prove something
about a harness that the page does not run, and A3 is the criterion that has to hold on the owner's phone.

**Consequence, stated plainly.** The page's own animation loop arrives with T-017b, and this task's implementation
does not start before it: the page draws a state per call today (T-017's D-003), so there is no loop to advance a
counter. Until then this task's renders are stills of frames the function produces, and the plan says so rather than
implying motion the owner cannot see yet. When the loop lands it calls `bandAt` on each animation frame with a counter
derived from the elapsed interval, and the front glides.
