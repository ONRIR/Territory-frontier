# O-4 - The docstring's missing-`</g>` mutation reports a different failure than it claims

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Closure: prepared 2026-12-09 and held off main by the owner's freeze, so the Status above stays OPEN. The substance is
fixed and verified; the docstring's compound recipe still names one deletion too many, measured, and the one-clause fix
with the measurements and the T-016 re-gate note are written up in
`agents/discussion/reviewer-o4-closure-prepared-2026-12-09.md`. O-4 closes when that fix is in the tree at main.

Reason: `tests/unit/screen-arrangement.test.mjs`'s docstring lists, among the mutations that must fail the file,
"drop one `</g>` from the drawing: the walk reports the panel unclosed instead of reading an empty body". Measured,
one dropped `</g>` does not reach the unclosed branch at all: the walk absorbs the groups that follow the panel, so
the panel's body reads the next panel's rects and strings and the exact-count assertion is what fails. The
unclosed branch is reachable and correct, but only when nothing closes after the body either. A1's criterion is met
either way - a body that does not close is a failure, not an empty panel - so this is a record defect, not a
behaviour one. It matters because `task.md` says this file is the pattern later renderer tasks will copy, and a
mutation recipe that does not reproduce the failure it names sends the next person hunting a report that is not
coming.

Evidence: at `d22e626`, dropping the minimap's own `</g>` in `drawMinimap` gives four failures in
`tests/unit/screen-arrangement.test.mjs`: "the minimap panel's body holds 455 rects where the whole body has 434"
and a string from the following panel attributed to the minimap. Dropping the minimap's `</g>` and the
`data-hud` group's `</g>` together gives six failures, every one of them "the minimap panel's group never closes: a
body that does not close is a failure, not an empty panel", at both viewports.

Proposed fix: say what the two mutations show - "drop the minimap's `</g>`: the body absorbs what follows it and the
count assertion fails (455 against 434); drop the `data-hud` group's `</g>` as well: the walk reports the minimap's
group unclosed" - and leave the assertions as they are.

## Architect response
