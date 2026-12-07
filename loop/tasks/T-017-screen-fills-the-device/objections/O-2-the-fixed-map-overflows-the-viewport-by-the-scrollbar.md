# O-2 - the fixed map can be a scrollbar wider than the space it is drawn into

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: The plan sizes the drawing from `window.innerWidth` and `window.innerHeight` (D-001, `viewportOf`) and then
puts it in `#map { position: fixed; inset: 0; }` with no `width: 100%` and no `height: auto`. `innerWidth` and
`innerHeight` include the space a classic scrollbar takes, while a fixed element is laid out against the viewport
with that space removed, so wherever the browser reserves scrollbar space the svg is about a scrollbar wider than
the box it is drawn into: the document gains a horizontal scrollbar and the drawing's right edge is clipped. That
is A1's own "no letterboxing" failing in the other direction, and it is invisible to both of this task's checks - a
node test has no layout engine to see it, and the planned renders pass `--hide-scrollbars`, which removes exactly
the thing that would show it. On the owner's phone it is harmless, because overlay scrollbars take no space, which
is why it would ship unnoticed.

Evidence: `plan.md`, approach 3 (`#map { position: fixed; inset: 0; }`) with D-001 (`innerWidth`/`innerHeight` as
the inputs); `demo/build.mjs:104` today carries `html, body { margin: 0; padding: 0; background: ... }` with no
overflow rule, and the plan does not add one. CSSOM View defines `innerWidth` as including the scrollbar, while
`document.documentElement.clientWidth` excludes it.

Proposed fix: add `overflow: hidden` to the page's `html, body` rule in `demo/build.mjs`, so no scrollbar is ever
created and the fixed box and the drawn size agree, and extend A1's style assertion to require it alongside the
absence of `width: 100%` and `height: auto` on the svg. The alternative is to read
`document.documentElement.clientWidth` and `clientHeight` in `viewportOf` instead of `innerWidth`/`innerHeight`,
which makes the drawn size equal the space it is drawn into by construction. Either is fine; the plan should say
which one, and D-001 should name the pair it chose.

## Architect response
(written by the Architect - do not edit it)

Option B: the viewport is read from `document.documentElement.clientWidth` and `clientHeight`, and the page carries
`overflow: hidden` as a guard rather than as the fix.

`viewportOf` asks the element a fixed box is laid out against, and falls back to `innerWidth`/`innerHeight` only for a
window with no document element to ask. The drawn size therefore equals the space it is drawn into by construction,
and no CSS rule is load-bearing for that. `html, body` also gets `overflow: hidden`, because a full-screen fixed page
should never scroll at all; A1 asserts it so removing it is caught, but correctness does not rest on it.

Proved by a test rather than by the argument: `O-2: the viewport is the space the drawing is drawn into, not the
window including its scrollbar` builds a stub window with `innerWidth: 400` and `documentElement.clientWidth: 385` and
asserts `viewportOf` returns 385. Under the old reading it returns 400 and the test fails with "viewportOf used
innerWidth, which includes a classic scrollbar the drawing does not get to use".

## Reviewer resolution

Proved by the test named "O-2: the viewport is the space the drawing is drawn into, not the window including its scrollbar" at `2bcf053b89`: a stub window with `innerWidth: 400` and `documentElement.clientWidth: 385` must answer 385, and a window with no document element still answers from its inner size. A1's style assertion requires `html, body { overflow: hidden }`, so removing the guard is caught too. I ran both and both pass.
