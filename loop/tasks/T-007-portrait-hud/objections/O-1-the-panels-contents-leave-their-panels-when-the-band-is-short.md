# O-1 - The panels' contents leave their panels when the band is short

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: the banded portrait arrangement gives the rail, the card and the toast whatever height the band leaves, but their contents need more, so text is drawn outside its panel - at 375x667 with two nations and at 390x844 with eight.

D-002 derives the rail, the card and the toast from the band and calls a narrow portrait "a narrow
card, not a broken screen". The rectangles are indeed inside the viewport and disjoint, which is what
the plan's narrow test asserts. Their contents are not: `layoutRail` lays five buttons into whatever
height the rail has, `layoutToast` draws a title and a detail line into whatever height the toast has,
and once the band is shorter than those need, the boxes fall outside the panel and are drawn over the
map. The same thing happens at the demo's own viewport as soon as the leaderboard takes the cap,
because the cap leaves the toast exactly `MINIMUMS.toast[1]` = 26 and its two lines need more.

## Evidence

Measured with my own walk over every box `layoutHud` returns, checking each against its own panel:

- **375x667, two nations**: `rail.buttons.4.label` (the STATS label) and `toast.detail` are outside
  their panels. Rendered from `demoScreen` at that viewport: the STATS label sits on the rail's bottom
  edge over the map's first row, the toast's second line ("2 NATIONS IN PLAY") is clipped by the
  panel's bottom edge, and the card's "DEFENSE POST / MISSILE SILO" row runs onto the map.
- **390x844, eight nations**: the leaderboard correctly takes the cap (203.08), which leaves the toast
  26 tall - and `toast.detail` is outside it. Eight nations is the case A1 names in terms of rows, so
  this is the criterion viewport, not an exotic one.
- The same walk over T-003's arrangement (a layout given no rectangle) finds **no** box outside its
  panel at 320x568 or 375x667, so this is introduced by the banded arrangement, not inherited.
- The plan's own narrow test only asserts panel rectangles inside the viewport, no two panels
  intersecting, and the cap winning over the floor, so it passes while the screen is clipped.

Proposed fix: derive each panel's minimum from what its own contents need, and use the banded arrangement only when the band can hold them, falling back to T-003's arrangement otherwise.

Take each panel's minimum from what its own contents need rather than from the declared `MINIMUMS`,
and only use the banded arrangement when the band can hold them; otherwise fall back to T-003's
arrangement, which already exists and is clean at these sizes. Concretely: derive the toast's minimum
as title plus detail plus padding (its two lines need about 40, not the 26 in `MINIMUMS.toast`) and
use that in the cap, so eight rows leave the toast room; derive the rail's minimum as its five buttons
with their glyph, label and gaps, and gate `banded` on the top band holding the tallest of the three
minimums. Then add the check that would have caught this: at 375x667 and at 390x844 with eight rows,
every box `layoutHud` returns must lie inside its own panel, not merely every panel inside the
viewport.
