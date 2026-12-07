# T-016 - A4 checks every box, and the money chip's delta follows what ran

**Requester:** the orchestrator operator (Main), at 15:55 EET on 2026-12-07, from the reviewer's O-14 and O-15.
**Depends on:** T-014 (the A4 test and the chip this task corrects). **Queued behind T-015:** the economy fix
keeps its place, and neither of these minors is folded into it.

## Goal

Close the two minors the reviewer left open when it approved T-014, so that no later renderer task builds on a
test with a blind spot in it.

## Where this comes from

**O-14.** A4 asks that every box of every panel is inside its own panel. `screen-arrangement.test.mjs` finds each
panel's strings with `/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/`, which stops at the first `</g>`: for a panel
whose drawing holds a nested group the captured body ends early, so the leaderboard's seven strings are read as
four and the rest of that panel is never checked. Everything drawn that is neither a string nor a hit rectangle is
unchecked in every panel - the strip's nine chip and control backgrounds, the card's seven, the action bar's six,
the rail's six, and the minimap's 434 map tiles. The reviewer's mutation, a `translate(0,120)` on the minimap's
scene that moves the whole map out of its own panel, left the file green at 4 pass 0 fail. The screen itself is
sound today - the reviewer's own probe walks 1034 boxes across both viewports and finds none outside its panel -
so this is about what the test would catch.

**O-15.** `demoScreen` decides the chip's delta fallback from the number (`movement === 0 ? null : movement`), so
it cannot tell a refused command from an end-step that legitimately netted nothing. A step whose gross equals
twice the upkeep moves the balance by zero and the chip prints the forecast instead of 0, which is the same
disagreement between the drawn value and the drawn delta that O-12 was raised for, in a narrower state. On the
demo state an `end-step` moves p1 by 47 and p2 by 62, so no step nets zero and the path is not reached today.
(A-024: this said 'every step moves 24'. 24 was the arithmetic while the economy charged the upkeep twice,
which T-015 removed; the figures are the reviewer's post-T-015 measurement. Nothing else in this file changed.)

## In scope

1. **Depth, not the first close.** Find each panel's body by counting `<g>` and `</g>` so a nested group cannot
   truncate it, and assert the count of groups opened inside a body is zero at the end (a body that never closes
   is a failure, not an empty panel).
2. **Every rect in a body.** Check every `<rect>` inside a panel's body against that panel's rectangle, not only
   the ones carrying `data-hit`, and keep the strings, the hit rectangles, the panel-against-panel check and the
   viewport check as they are.
3. **The mutation that proves it.** The reviewer's own: `translate(0,120)` on the minimap's scene must make the
   file fail, at both viewports, and the failure must name the minimap.
4. **O-15.** Decide the chip's delta fallback from what ran rather than from the number: the delta is the movement
   when some outcome is an accepted `end-step`, and the nation's forecast only when no settlement ran at all. A
   step that nets zero then prints `0`, which is true. A1 stays green because a refused build has no accepted
   `end-step`.
5. **A test for the zero-net step.** A step whose settlement reports a net of zero draws `0` as its delta, not the
   forecast - asserted against a state built for it, not by waiting for the demo to reach one.

## Out of scope

- Any change to the layout, the panels or the drawing, beyond what these two fixes require.
- The economy: the double charge is T-015's, and this task does not touch it.
- A new renderer feature, a new panel, or a new control.

## Rules that apply to this task

- Every mutation named here is run and reverted, and the file's docstring names it.
- A test that passes because it looked at nothing is a failure: each count the test relies on is asserted to be
  what it claims (groups found, rects found, strings found).
- The A4 pattern is what later renderer tasks will copy, so it is written to be copied: one helper that returns a
  panel's body by depth, and one that checks a body.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the tests and
the mutations it ran.
