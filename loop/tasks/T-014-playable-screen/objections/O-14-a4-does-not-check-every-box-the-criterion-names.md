# O-14 - A4 does not check every box the criterion names

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: code
Severity: minor

Reason: A4 asks that every box of every panel is inside its own panel. The test checks the drawn strings and the
hit rectangles, and it finds each panel's strings through `/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/`. That
pattern stops at the first `</g>`, so for any panel whose drawing contains a nested group the body it captures
ends early and the rest of that panel is never checked: the leaderboard draws seven strings and the test sees
four. Everything drawn that is neither a string nor a hit is unchecked everywhere - the strip's nine chip and
control backgrounds, the card's seven, the action bar's six, the rail's six, and the minimap's 434 map tiles.

Evidence: a probe over both viewports counts, per panel, the strings and rectangles inside the real group
(balanced depth) against what the test's pattern captures: leaderboard 7 strings real, 4 captured; every other
panel complete. Mutation: I gave `drawMinimap`'s scene a `translate(0,120)`, which moves the whole map 120 px
down out of its own panel, and `screen-arrangement.test.mjs` stayed green at 4 pass 0 fail. Today's artifact is
sound - my own probe walks all 1034 boxes across both viewports and finds none outside its panel - so this is
about what the test would catch, not what the screen does.

Proposed fix: find each panel's body by counting `<g` and `</g>` rather than by the first close, and check every
`<rect>` inside a body against that panel's rectangle, not only the ones carrying `data-hit`. Add the minimap
mutation above and confirm the file fails.

## Reviewer closure (sweep, 2026-12-07 22:05 EET)

CLOSED-BY-SWEEP. Closed in substance by T-016's work on the same file, never marked.

What closed it: `tests/unit/screen-arrangement.test.mjs` now finds each panel's body by walking `<g>` depth
(`bodyOf`, lines 104-157), applies the transforms of the groups a box sits in (D-001), and accounts for every `<rect>`
in the file rather than only the ones carrying `data-hit` (lines 63-66, D-003). Its header names both blind spots as
this objection found them.

The mutation the objection used as its evidence, re-run by me at the tip before closing: wrapping the minimap's
drawing in `<g transform="translate(0,120)">` inside its own panel group fails the file with 6 failures at the two
viewports, including "a rect in the minimap panel is drawn outside it: x=250 y=770 w=140 h=115 is not inside x=250
y=650 w=140 h=115" and "MINIMAP is drawn outside the minimap panel". It was 4 pass 0 fail when this was raised.
Restored, worktree clean.

One record defect noted, not reopened: the test's header attributes these to "T-016's O-14" and "T-016's O-15", and
`src/ui/screen.mjs:199` does the same for O-15. Both objections are filed under T-014, which is where they were
raised. The attribution is off by a task; the work is right.
