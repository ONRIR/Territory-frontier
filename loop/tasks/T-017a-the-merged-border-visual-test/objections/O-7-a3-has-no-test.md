# O-7 - A3 has no test, and the three assertions the approved plan named for it do not exist

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A3 is the criterion the owner's direction document calls "the hard test": at every animation frame, not at a
sample of frames, the tiles the picture claims as owned equal the engine's owner map for that frame, and at the end of
the animation the drawn edge is identical to the settled border. The approved plan named three assertions for it: the
claimed set compared with the engine's map at every frame, the last frame's boundary path compared for exact equality
with the settled boundary path, and every updated element's `data-owner` compared with the engine's owner for its
tile.

None of the three exists. `grep -rn 'A3' tests/unit/*.test.mjs` finds no test belonging to this task, and
`grep -rn 'data-owner' tests/` finds three uses, none of them a per-frame comparison against the engine's map. What the
round does have is adjacent to A3 without being it: `tests/unit/front-loop.test.mjs:73-87` proves a frame rewrites the
band element and leaves the drawing's `innerHTML` byte-identical, which implies the claimed set cannot drift within a
step, and `tests/unit/front-band.test.mjs` proves the band is a stroke with no fill and fades to nothing. Both are
good and neither is the comparison A3 names. An implication is not the assertion: the day a frame touches a fill, or a
step's diff is applied to the wrong nation, the suite stays green.

This is a criterion with no test that would fail without the work, which is the rule every box in this loop is held
to, so the box cannot be ticked.

Evidence: `acceptance.md` A3; `plan.md`'s A3 test plan (three assertions, no sampling); the absence of any A3 test in
`tests/unit/`; `tests/unit/front-loop.test.mjs:73-87` and `tests/unit/front-band.test.mjs:58-63` as the nearest
neighbours.

Proposed fix: one test that mounts the screen with a front and a step's diff, then for every frame from 0 to
`framesPerStep` inclusive: reads the drawn owners out of the picture (the `data-owner` of every tile polygon, which is
the drawing's own claim) and compares the set with the engine's owner map for the step, byte for byte on the sorted
key list; asserts the updated elements' `data-owner` equals the engine's owner for their tile; and on the settled
frame compares the band element's `d` and the merged border path's `d` with the path the settled state produces, for
exact equality. State in the test that every frame is visited by construction (the loop bound is the frame count), and
mutate once to prove it bites: apply a step's diff to the wrong nation and watch the per-frame comparison fail.
