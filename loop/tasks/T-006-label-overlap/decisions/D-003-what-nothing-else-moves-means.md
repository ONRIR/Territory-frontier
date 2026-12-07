# D-003 - What "nothing else moves" means, measured

Status: ACCEPTED - T-006-label-overlap reached DONE at candidate eb7a6d21, gate PASS (pass=124 fail=0, `loop/tasks/T-006-label-overlap/gate/gate-r1-main.log`)

The acceptance criterion started as "the demo's page is byte-identical before and after", on O-6's
premise that the guard never fires on the demo. Measurement killed the premise: the mixed comparison
rejects p2's candidates at 12,14 and 12,15 on the demo and accepts 12,11, so the correct fix moves
that label to 12,14.

What the fix can prove, and what A2 now asks for:

- **The border layer and the icon layer are byte-identical** at 844x390 and at 390x844. They do not
  depend on labels at all; the fix is inside `nationLabels`. The test holds a sha256 of each layer
  taken from the code at `fc8ebc1`, the commit before the fix, so the property is asserted rather
  than described. A later task that changes borders or icons on purpose updates the constant in the
  same commit, and the test's comment says so.
- **Every T-004 test file passes unchanged**, including the three-camera label test that asserts one
  label per visible nation, inside its own territory, inside the visible rectangle, disjoint, with
  `flagged === 0` - which the moved label still satisfies.
- **The label layer moves only where the guard was inventing a rejection**, which is recorded in
  `evidence/guard-in-mixed-space.txt` so the reviewer can check the claim against the log.
