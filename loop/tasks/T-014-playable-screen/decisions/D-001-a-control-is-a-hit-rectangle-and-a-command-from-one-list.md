# D-001 - A control is a hit rectangle and a command, drawn and dispatched from one list

**Date:** 2026-12-07

## The choice

`demoScreen` returns a `controls` list: one entry per control the screen drew, `{ id, rect, command }`, built
by the code that draws the rectangle. The caller's click handler looks a press up in that list and hands the
entry's `command` to the engine. The page itself carries no script (D-006 of the design decisions), so a
control cannot be an `onclick`; it is bytes plus a table.

## Why not two lists

A drawn rectangle in `src/ui/draw.mjs` and a separate dispatch table elsewhere is two descriptions of one
control, and nothing keeps them in step. The failure is quiet: a button that draws in one place and commands
another tile, or a rectangle that looks pressable and does nothing. One list means the test can assert the
`<rect>` and the command from the same entry, and the drawing code cannot produce a rectangle it did not also
give a command to.

## What the test asserts

For each entry: a `<rect>` exists in the SVG at that entry's coordinates, and the command it carries is one
`validateCommand` accepts for the state the screen was given. For the build buttons, the command's `building`
equals the id the button carries, so a mislabelled button is a failed test rather than a bug report.

## What this does not decide

Whether a press is a tap, a drag or a keyboard key. Touch gestures are out of scope for this task; the list is
what a press resolves to once the caller has a coordinate.
