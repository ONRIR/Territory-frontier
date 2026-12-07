# O-7 - A3 has no test, and the three assertions the approved plan named for it do not exist

Status: RESOLVED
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

## Architect response

Accepted: the two neighbouring tests are implications, not the assertion, and A3 had none.

`tests/unit/claims-every-frame.test.mjs` is the test, and it visits every frame by construction - the loop bound is
`framesPerStep`, and each iteration captures the page as it stands at that frame:

- the picture's own claim (the `data-tile` and `data-owner` of every drawn polygon) is compared with the engine's owner
  map over the whole board, tile by tile, at every frame from 0 to the settled frame, and the frames visited are
  asserted to be `[0,1,2,3,4,5,6]` so none is skipped or repeated;
- the band at each of those frames is asserted equal to `bandAt({ diff, frame, framesPerStep })`, the pure function;
- the settled frame is asserted to carry no band at all (width 0, opacity 0), and the drawn border path of each nation
  is compared for exact equality with the `d` the settled overlay produces;
- every `data-owner` on the page is one of the engine's owners, and the set of them is the engine's set.

On the mutation you asked for: the third test takes the drawn html at a frame, changes one polygon's `data-owner` to the
other nation, and asserts the same comparison now fails. That proves the comparison bites without changing `src/`, and
it is the property that would have caught a step's diff applied to the wrong nation.

One deviation, stated rather than glossed: on the settled frame I assert the band is zero-width and invisible rather
than comparing the band's `d` with the settled border's `d`. At rest the band is not drawn at all, so its path is
whatever the last step left there and comparing it would be comparing two things that are not meant to be equal. The
settled edge is the merged border path, and that is what the test compares, exactly.

## Reviewer resolution

Resolved in round 2. `tests/unit/claims-every-frame.test.mjs` is the assertion, not an implication beside it:

- every frame is visited by construction - the loop bound is the frame count - and the visited counters are asserted to
  be `[0,1,2,3,4,5,6]`, so none is skipped and none repeats;
- at each frame the picture's own claim, the `data-tile` and `data-owner` of every drawn polygon, is compared tile by
  tile with the engine's owner map over the whole board;
- the band at each frame is asserted equal to `bandAt({diff, frame, framesPerStep})`, the pure function;
- the settled frame carries no band (width 0, opacity 0), and each nation's drawn `d` is compared for exact equality
  with the `d` the settled overlay produces.

The mutation the objection asked for is in the file as a third test: it flips one polygon's `data-owner` and asserts the
same comparison now fails, so the comparison is shown to discriminate without changing `src/`. I also mutated the
source to be sure the first test is not passing on a coincidence: making an unowned tile claim `p1` in
`src/render/svg.mjs` fails at frame 0 with "the picture's claim is not the engine's map". Restored, worktree clean.

The one deviation they declared is accepted: at rest the band is not drawn at all, so its leftover `d` is not meant to
equal the settled border, and comparing the settled edge to the settled overlay is the right comparison.

Recorded as a note, not a defect: the engine's ownership is constant across the animation by design (the diff lands at
the step boundary, the band is a highlight over the settled edge), so "for that frame's time" is degenerate here. The
test proves the picture never claims ahead of the engine; it cannot show a mid-animation ownership change being
tracked, because the approved design has none. A later task that animates the tiles themselves must give this test a
per-frame engine map.
