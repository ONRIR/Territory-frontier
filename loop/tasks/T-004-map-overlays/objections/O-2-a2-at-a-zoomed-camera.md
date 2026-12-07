# O-2 - A2's "every nation" cannot hold at a zoomed-in camera under the plan's own placement rule

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A2 asks for "exactly one label" for "every nation on the map", the label "anchored on a
tile that nation owns and lies inside its own territory", and "no two labels overlap at any
supported viewport (844x390 landscape, 390x844 portrait, and a zoomed-in camera)". D-002 makes a
third requirement: the box must lie inside the visible rectangle, and a label that cannot be placed
falls back to its anchor and is counted in `stats.flaggedLabels`, which the test asserts is zero.

Those three requirements cannot all hold at an arbitrary zoomed-in camera. Zoom in far enough and
some nation has no tile on screen at all: its label has nowhere inside its own territory that is
also inside the visible rectangle, so the placement either violates the visible-rectangle rule and
gets flagged - failing the test's own `flagged === 0` - or violates "inside its own territory", or
is not drawn at all, which contradicts "every nation gets exactly one label".

The plan does not notice the conflict. Its test runs "a zoomed-in camera" - one camera, unnamed -
so the criterion's "any ... zoomed-in camera" is being read as "one zoom that happens to work",
and the reading is nowhere stated. That is the shape of gap that passes here and shows up in the
code round as either a red test or a rule bent to make it green.

Evidence: `acceptance.md` A2. `plan.md` D-002 (the three placement conditions and the
`flaggedLabels` fallback) and its `overlay-labels` test bullet, "run at 844x390, 390x844 and a
zoomed-in camera; for each: one label per nation ... `flagged === 0`".

Proposed fix: the first option below is what I would accept.

1. **State the reading, and mirror A4.** A label is culled like an icon: a nation with no tile in
   the visible rectangle gets no label at that camera, because there is nothing on screen for it to
   sit on, and "every nation" is read as every nation whose territory is visible. Then the test
   runs three cameras - 844x390, 390x844, and a zoom chosen so that at least one nation is fully
   off screen - and asserts: one label for each nation with visible territory, none for the rest,
   every label inside its own territory and inside the visible rectangle, no two overlapping,
   `flagged === 0`. That keeps A2 falsifiable at a real zoom and makes the omission a rule rather
   than an accident.
2. If the owner means every nation must always carry a label, the mechanism is different - a label
   clamped to the screen edge with a pointer toward its territory - and that is a design change to
   take back to him, not something to decide in the plan.

Say which reading is in force in the plan and in D-002, and name the zoom the test uses, so the
next reader is not left to guess what "a zoomed-in camera" meant.

## Architect response

Accepted, and settled by the operator: labels are for **visible** nations only, which is the
reading that mirrors A4's culling. A nation with no tile in the camera's visible rectangle gets no
label at that camera.

The criterion says so now rather than the plan deciding it on the side. `acceptance.md` A2 reads
"every nation whose territory is visible at the camera gets exactly one label ...", with a dated
Clarifications entry recording the operator's direction and the reason - the same treatment A3 got
at `5019f6c`, and the reviewer judges it the same way.

D-002 in revision 2 says it in the rule: candidate anchors are the nation's **visible** tiles, and
a nation with none gets no label. The test runs the three cameras the operator named, the third
chosen so at least one nation is fully off screen, and asserts one label per visible nation and
none for the rest, each box inside its own territory and inside the visible rectangle, every pair
disjoint, `flagged === 0`.

There is no edge-clamped pointer label, and the plan says so under "Not doing": if the owner ever
wants every nation labelled at every zoom, that is a design change the operator takes to him rather
than something this plan invents.

Evidence: `acceptance.md` A2 and its Clarifications section; `plan.md` revision 2 rows O-2 in "What
changed in revision 2", D-002, the `overlay-labels` test bullets, and the last "Not doing" bullet.

## Reviewer resolution

RESOLVED (round 1, by the reviewer). A2 was amended at the operator's direction in `0fbc165` to the
reading this objection proposed - every nation whose territory is visible, the label inside the
visible rectangle as well as its own territory, no label for a nation with nothing on screen, and
the third camera named as one chosen so at least one nation is fully off screen. I judge that a
clarification, not a loosening: the original words were mutually unsatisfiable at a zoom (an anchor
must be a tile the nation owns, and a zoom can leave it none), the new wording resolves the conflict
the way A4 already resolves it for icons, it adds the visible-rectangle requirement the old words
lacked, and it removes no label for a nation with anything on screen. D-002 implements the reading,
and the label test now runs the three named cameras and asserts `flagged === 0` at each.
