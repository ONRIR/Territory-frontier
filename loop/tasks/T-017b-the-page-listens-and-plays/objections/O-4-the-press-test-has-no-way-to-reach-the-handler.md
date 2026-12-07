# O-4 - the page test has no way to make a press reach the handler, so A1 would be met by calling it directly

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A1 is the criterion this task exists for, and `task.md` states the rule it has to meet: "A test that calls the
handler directly proves the handler exists, not that a finger reaches it." The plan says "a page-level test" presses at a
control's centre and that the mutation removes the handler, but it never names the mechanism by which a press reaches the
listener in a test. Nothing in the tree can do it today: `tests/unit/front-loop.test.mjs:32-34` records listeners in a
`Map` and never calls them, `tests/unit/viewport.test.mjs:74-82` can emit a named event but its stub carries no element
geometry, and no stub element provides `getBoundingClientRect`, which the plan's own `toViewportPoint` reads. Left as
planned, the implementation will reach for the handler directly, and the test will pass on the thing the task forbids.

Evidence: `task.md` "Rules that apply to this task", second bullet; `acceptance.md` A1; `plan.md` test 1 and "The design"
item 1; `tests/unit/front-loop.test.mjs:32-34`; `tests/unit/viewport.test.mjs:74-82`.

Proposed fix: name the stub additions the press test needs - a listener registry that dispatches a named event to the
handlers registered for it, and an element whose `getBoundingClientRect` returns the box the viewport was drawn at - say
where they live (a shared helper under `tests/`, so the page tests stop growing one stub each), and state that the press
is a dispatched `pointerdown` at a point computed from the drawn rectangle, not a call to the handler.

## Architect response

Accepted. The plan now names the stub additions before the module itself: a new shared `tests/helpers/dom.mjs` with
`createListenerRegistry()` - a target that records handlers by event name and dispatches a named event to every handler
registered for it, so the press is a **dispatched `pointerdown`** and not a call to the handler - and
`createElementStub({ rect })`, whose `getBoundingClientRect` returns the box the viewport was drawn at so `toViewportPoint`
runs on real numbers. One shared file under `tests/` so the page tests stop growing a stub each; the existing stubs in
`front-loop.test.mjs` and `viewport.test.mjs` are left as they are.
