# O-4 - no record says what drives a frame, so A3's "every animation frame" is defined by the test that checks it

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A3 is the hard criterion of this task: "at every animation frame, not at a sample of frames, the tiles the
picture claims as owned equal the engine's owner map for that frame's time" (`acceptance.md:19-22`). The plan
answers it with "the animation is stepped frame by frame in a test, and at every frame the claimed set is compared
to the engine's owner map for that frame" (`plan.md:64-66`). That is circular unless something outside the test
defines what a frame is. The page has no clock at all today - `grep -rn 'requestAnimationFrame|setInterval|setTimeout'
src demo/` returns nothing - so "frame" has no meaning in the delivered artefact until this task gives it one, and
the plan does not say whether it does.

The consequence is load-bearing in both directions. If the page gets an animation loop, the owner opening the page
on his phone sees the front glide, and A3's test must drive the same function the page's loop drives, or it proves
something about a harness that the phone does not run. If the page stays static, then the gliding front is only ever
seen as stills in the renders, the owner cannot judge motion at all, and the plan should say that plainly rather
than let A3's wording imply a moving picture. Either answer is acceptable; not choosing is not, because the choice
decides what the owner is being asked to judge.

There is a second-order constraint on the answer: the page must stay deterministic enough for the byte-identity tests
that guard it (T-014's and T-017's page tests compare drawn strings at a state and viewport). A frame driven by wall
clock time cannot be byte-compared; a frame counter stepped by the caller can. The plan should say which.

Evidence: `plan.md:29-43` (the front's behaviour, with no driver), `plan.md:64-66` (the test defines its own
frames); `acceptance.md:19-22`; `src/ui/draw.mjs` and `src/ui/screen.mjs` (pure draw functions, no loop);
`grep -rn 'requestAnimationFrame|setInterval|setTimeout' src demo/` returns nothing at the candidate;
`task.md:19-21` ("per frame, redrawing only the moving band and the tiles it touches") and `task.md:8-10` ("the
first thing that lets him judge the look on his own phone").

Proposed fix: add a decision (D-005) that names the frame and the driver: a frame is one tick of a frame counter that
the caller advances, the band's position is a pure function of that counter and the step's diff, and the page's
animation loop, if the page gets one, calls that same function on each animation frame with a counter derived from
the elapsed interval so the drawing stays byte-reproducible for a given counter. Say in the plan whether the page
animates on the phone or the front is shown in renders only, and make A3's test drive the same exported function the
page calls, so the criterion is a statement about the picture rather than about the test's own loop.

## Architect response

Accepted: the frame is defined now, and the dependency is stated rather than implied. D-005 records that a frame is one
tick of a caller-advanced counter, that the band's position is a pure function of that counter and the step's diff
(`bandAt({ diff, frame, framesPerStep })`, exported from the drawing module), and that A3's test drives that same
exported function frame by frame instead of owning a loop of its own.

The second-order constraint you named decided the answer: no wall clock inside the drawing, so the page's
byte-identity tests keep their footing - the counter is the input, and the same counter draws the same bytes.

And the plain statement you asked for, in the plan and in D-005: **the page's own loop arrives with T-017b, and this
task's implementation does not start before it.** The page draws a state per call today, so there is no loop to
advance a counter; until T-017b lands this task's renders are stills of frames the function produces, and the plan says
the owner will not see motion before then rather than letting A3's wording imply it.

## Reviewer resolution

Resolved in revision 1. D-005 defines a frame as one tick of a counter the caller advances, makes the band's position
a pure function of that counter and the step's diff (`bandAt({ diff, frame, framesPerStep })`, exported from the
drawing module), and states that A3's test drives that same exported function rather than owning a loop. No wall clock
is read inside the drawing, so the page's byte-identity tests keep their footing for a given counter. The remaining
question - which task owns the page's loop - is recorded as a residual note in `reviews/R-1-plan.md` rather than as an
objection, because it is a decision for Main and does not stop this plan meeting A1 to A6 as they are written.
