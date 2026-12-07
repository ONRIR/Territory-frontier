# O-1 - The plan changes T-003's HUD modules, which task.md puts out of scope

Status: OPEN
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
