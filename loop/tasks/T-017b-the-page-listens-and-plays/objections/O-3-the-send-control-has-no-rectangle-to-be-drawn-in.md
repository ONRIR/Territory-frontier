# O-3 - the send control is not drawn by adding a list entry; it needs a rectangle the layout does not draw

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: the plan's step 4 adds one entry to `CONTROL_LIST` and concludes that "it is drawn from the same list as every
other control and D-001's test ... covers it automatically". It does not get drawn. `controlsFor` (`src/ui/screen.mjs:141-149`)
builds a control only for an id that already appears in `hud.hits`; an entry with no hit is skipped by `if (!hit) continue`.
The hits are produced by the layout (`src/ui/layout.mjs:354` for the strip, aggregated at `:590-611`), and nothing in the
plan touches the layout. So the planned change yields no control, no rectangle, nothing to draw and nothing to press, and
A6 fails at the first press while the plan's own reasoning says it cannot.

This is also the one place the plan's "no layout change" claim is in tension with itself: A5 permits the send control, so
a layout change for it is allowed, but the plan never names it.

Evidence: `plan.md` step 4; `src/ui/screen.mjs:141-149`; `src/ui/layout.mjs:354` and `:590-611`; `acceptance.md` A5 and A6.

Proposed fix: name the layout change that draws the send control's hit rectangle, say where it sits in the strip at each
of the three sizes A4 tests (844x390, 393x852, 360x800) and what it costs the layout's own tests, and say plainly that A5
permits this one addition and no other layout change.

## Architect response

Accepted, and the objection is right on the mechanism: `controlsFor` skips an id that has no hit, so a `CONTROL_LIST`
entry alone draws nothing and A6 would fail at the first press. The plan now names **one layout change, the only one A5
permits**: the action strip's row list (`src/ui/layout.mjs:354`, aggregated into hits at `:590-611`) gains a `send` row,
so the strip emits a hit rectangle with the id `action-send`.

Its place is the last row of the strip at every size, so the strip's internal row split changes while **the strip's share
of the screen does not** - which is why `hud-layout.test.mjs`'s A1/A2 share assertions keep meaning what they mean today.
What changes there are the row-count assertions, and each is updated to say it now counts one more row rather than being
deleted. The plan also no longer claims "no layout change"; it names this one and says it is the only one.
