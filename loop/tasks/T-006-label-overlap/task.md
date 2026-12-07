# T-006 - The label overlap guard: one coordinate space, and the fixture that proves it

**Requester:** the orchestrator operator, on the owner's instruction. It is T-004's O-6, split out
at the operator's direction so it does not ride in T-007 (registered as T-005): a render fix does
not belong inside a portrait-layout task, which is the same reason O-1 was separated. It also runs
before T-007, because that task's tests would otherwise encode the wrong label positions.
**Depends on:** T-004 (the overlay the guard lives in).

## Goal

Make the "clear of every label already placed" rule in `nationLabels` actually run, by comparing
boxes in one coordinate space, and add the fixture that fails while it does not.

## Where this comes from

T-004's O-6, in the reviewer's words: `nationLabels` keeps the boxes it has placed in screen pixels
- it pushes `box: shifted` - but builds each new candidate from `tileCenter`, which is in world
coordinates, and then compares the two with `overlaps`. The comparison is offset by the camera
shift, 12.4 pixels at 844x390 and 190 at 390x844 on the demo, so the guard cannot see an overlap
and the plan's placement step 3 is not implemented as written.

The reviewer could not show an overlapping pair on the demo or on the fixtures it built, because a
box has to have all four corners on tiles its own nation owns, and compact territories that do not
interleave keep two such boxes apart. It becomes visible where territories interleave, which is
where the map is heading - so the fix comes with a map built to interleave.

Measuring it before the plan round found a second half to the defect: the mixed comparison is not
only blind to real overlaps, it also rejects pairs that do not overlap. On the demo it refuses
p2's candidates at 12,14 and 12,15 - p1's *screen* box happens to intersect them in *world*
coordinates - and pushes the label to 12,11. So the fix moves that label to 12,14, which is where
it belongs; the measurement is in `evidence/guard-in-mixed-space.txt` and A2 asks for what the fix
can prove rather than for an unchanged page.

## In scope

1. **One space in `src/render/overlay.mjs`**: `placed` holds the box as computed, in world
   coordinates, and the shift is applied once, when the label is emitted.
2. **The fixture**: a map whose two nations' territories interleave enough that both nations have
   acceptable boxes in the same place - a checkerboard of owned tiles does it, because every corner
   of a three-column box lands on a tile of the same parity as its anchor. The test asserts both
   nations are labelled, `flagged === 0`, and no two boxes overlap.
3. **Evidence that the fixture bites**: the same test run against the pre-fix code reports the
   overlapping pair. Recorded in the task, not asserted by a test.

## Out of scope

- Anything else in the overlay: borders, icons, ratios, culling, the label's box sizes, its layout
  or its words.
- T-007's portrait layout, the camera, the fit, `src/core/`, and the chrome.
- Changing the placement rule itself. Step 3 as the plan wrote it is right; it is not being run.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: the same viewport and snapshot still produce a byte-identical SVG.
- The demo's border and icon layers must not move, and its labels must stay correct. Its label
  placement does move, because the mixed comparison was rejecting a placement that is right.

## Definition of done

`loop/tasks/T-006-label-overlap/acceptance.md`, every box ticked, a green gate on `main`, and a
reviewer approval that cites the tests it ran.
