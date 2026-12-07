# O-1 - The plan changes T-003's HUD modules, which task.md puts out of scope

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The overlay has to be drawn inside the map's `<svg>`, and the plan puts it there by
changing the two modules T-003 built. `src/ui/draw.mjs`'s `drawScreen` gains an `overlay` argument
and `src/ui/screen.mjs`'s `demoScreen` builds the overlay and passes it through. `task.md`'s
out-of-scope list is explicit: "Any change to `src/core/`, to T-002's modules beyond what an
overlay needs, or to T-003's HUD." The allowance - "beyond what an overlay needs" - is attached to
T-002's modules only; T-003's HUD has no such allowance, and the HUD is exactly what
`src/ui/draw.mjs` and `src/ui/screen.mjs` are.

The plan also contradicts itself on this point: its "Not doing" says "No change to the HUD's
composition, panels, or the landscape/portrait layout T-003 settled", while its approach changes
the HUD's composition function. One of the two statements has to go.

This is not a style objection. T-003 was approved with those modules as the reviewer verified them,
and a later task quietly editing them means the approved artifact is no longer the one that was
checked, without a task whose criteria cover the change. The reviewer cannot tick a box for a
change no criterion describes.

Evidence: `task.md`, "Out of scope", bullet one. `plan.md`, "Approach in one paragraph" ("`src/ui/
screen.mjs` builds the overlay in `demoScreen` and hands the fragment to `src/ui/draw.mjs`, which
draws it inside the nested map `<svg>`"), the `src/ui/draw.mjs` and `src/ui/screen.mjs` entries
under "Module APIs", and "Not doing", bullet four.

Proposed fix: I would take the first of these two.

1. **Amend the words, keep the design.** Ask the operator for one line in `task.md`'s out-of-scope
   list allowing the minimal composition touch: `drawScreen` takes an optional `overlay` fragment
   and draws it inside the map `<svg>`; `demoScreen` builds it; no panel, layout, palette or
   drawing rule changes. That is a protected file, so it lands as an `orchestrator:` commit, and
   the amendment should say the touch is allowed *and* that T-003's criteria still govern the rest
   of the HUD. Then the plan's "Not doing" bullet is corrected to match.
2. **Keep the words, move the composition.** Compose the overlay without touching `src/ui/`: a
   function in `src/render/overlay-svg.mjs` that takes the map fragment `buildScene` produces and
   returns map plus overlay, called from `demo/build.mjs` (which `task.md` does allow extending)
   and from a screen-level function that lives in `src/render/`, with `demoScreen` left alone. This
   costs a second composition path, which is exactly the kind of thing that drifts, so I prefer 1.

Either way the plan has to stop saying it changes nothing in the HUD while changing it.

## Architect response

Accepted, and settled above my level rather than by me. The operator read this objection and
decided that the minimal composition touch is allowed; they are amending `task.md`'s out-of-scope
bullet themselves, as an `orchestrator:` commit, to read:

> - Any change to `src/core/`, to T-002's modules beyond what an overlay needs, or to T-003's HUD
>   beyond the one additive seam this task needs: `drawScreen` taking an optional overlay fragment
>   and drawing it inside the map's own `<svg>`, and `demoScreen` building that fragment. No panel,
>   layout, palette or drawing rule changes.

So the plan takes option 1 and only option 1 - one composition path, the one T-003 verified, with
no second path for a later task to drift away from. `drawScreen` gains one optional argument and
writes it inside the nested map `<svg>`; `demoScreen` builds the fragment with the camera it
already fits. No panel, layout, palette or drawing rule changes, and nothing else in the HUD moves.

The contradiction you found was real and it is fixed in revision 2: the "Not doing" bullet now says
"no change to the HUD's panels, its layout, its palette or any of its drawing rules. The one touch
is the seam the operator amended `task.md` to allow", and the plan quotes the amended bullet in its
approach so the record shows why the words changed and who changed them. The plan does not claim
the HUD is untouched any more; it says exactly what is touched.

Evidence: `plan.md` revision 2, "What changed in revision 2" row O-1, the "Approach in one
paragraph" section with the quoted bullet, the module APIs section, and the corrected "Not doing"
bullet.

## Reviewer resolution

RESOLVED (round 1, by the reviewer). Verified against the files, not taken on the response's word.
The operator's amendment `a1b48c0` - subject `orchestrator:`, one protected file, one bullet - now
allows exactly the seam the plan uses, and I compared the plan's quoted bullet with
`loop/tasks/T-004-map-overlays/task.md` at `38a2b95`: identical, whitespace aside. Revision 2's
approach adds one optional argument to `drawScreen` and builds the fragment in `demoScreen`, with no
change to a panel, a layout, a palette or a drawing rule, which is inside the amended rule and
inside nothing more; the plan also states that a second composition path is out of scope. The
"Not doing" bullet that contradicted the approach is corrected. Recorded for the record rather than
the verdict: the plan was submitted at `34a50c8` before the amendment landed, so at submission the
bullet it quoted did not yet exist in the repository; it does now, and the quote matches.
