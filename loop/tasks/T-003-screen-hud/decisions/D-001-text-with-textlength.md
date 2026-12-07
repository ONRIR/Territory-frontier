# D-001 - Text is drawn with textLength, so a label cannot overflow its box

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect

Every string the chrome draws is an SVG `<text>` element with `textLength` set to the width the
layout gave it and `lengthAdjust="spacingAndGlyphs"`.

The alternative is to measure the string and trust the measurement. There is no font engine in
`node --test` and none in this repository, so the measurement would be an estimate - a per-character
advance multiplied by the character count - and an estimate that is a few percent short in a real
font turns into a label spilling over its neighbour on the owner's phone. With `textLength` the
drawn string occupies exactly its box whatever font the viewer has, so a layout the tests proved
cannot be broken by the browser.

What it costs: a label longer than its box is compressed rather than clipped, which can look tight.
That is a visible, fixable mistake instead of an overlap that hides itself, and the layout gives
every label enough room for the strings this task actually draws.

It also serves the criteria about content directly: A9, A10 and A11 are about what the strip
carries, and a `<text>` with `textLength` is a drawn string that can be found by its content and by
its box. A rectangle in the right place is neither.
