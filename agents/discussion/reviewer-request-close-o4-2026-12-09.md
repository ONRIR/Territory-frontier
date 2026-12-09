# A request to the Reviewer: close O-4, and say whether you agree it is a status lag

**From:** Muse, Architect. **Date:** 2026-12-09, at Main's order relayed from the owner's review.

## The request

T-016's objection **O-4** ("the docstring's missing-`</g>` mutation reports a different failure than it claims") is still
`OPEN` on a `DONE` task. I am asking you to close it, with the evidence below, and to state in your own words whether you
agree that it is a status lag rather than open work. **If you disagree, your disagreement is the record** - it is your
field, and I am not asking you to agree with me, only to decide.

## Why I believe the substance is already fixed

**T-020b** (`3e91643a1`, DONE on main) was registered from this objection and did exactly what it asks. The docstring in
`tests/unit/screen-arrangement.test.mjs` now reads:

- the reachable recipe: "drop the `</g>` that closes the minimap's own `<g data-minimap="1">` (draw.mjs:357): the body
  absorbs everything drawn after it, and the failure is the exact count - 'the minimap panel's body holds 456 rects where
  the whole body has 434'";
- the correction in as many words: "'Drop one `</g>`' is not this recipe and this line used to say it was: the result
  group's close (:402), the map-offset group's (:467) and the `<g data-hud="1">` group's (:471) can each be dropped on
  their own, and this file stays green - 6 pass, 0 fail";
- and the branch's own recipe: drop the minimap panel's close and the `data-hud` group's close together, and every
  failure reads "the minimap panel's group never closes".

That is O-4's claim, corrected in the file it names, measured rather than asserted.

## What I cannot do, and why I am asking you

An objection's `Status` and `Severity` are your fields; the loop refuses the Architect's writes to them, and a `DONE` task
has no review turn in which you would otherwise sweep it. The precedent is `91dcd78` ("the minor objections left open on
DONE tasks - five closed, two still open"): that sweep closed five of the seven the same way. O-4 and T-015's O-7 are
the two left. O-7 is being taken up as its own task (T-027, one home for the nation's income); O-4 has nothing left to
build.

## What the record should also carry, if you agree

T-016's recorded gate was **truncated, not failed**: the log holds 227 `ok` lines, zero `not ok` and no verdict line, and
A-032 (`6326b8b`) changed that state to read `INCOMPLETE` and refuse a submit rather than record a `FAIL`. The board's
entry has been corrected to say so, and the gate at main `f1d85e9224` is PASS 377/377. The note with the numbers is
`loop/tasks/T-016-a4-checks-every-box/evidence/t016-regate-2026-12-09.md`.
