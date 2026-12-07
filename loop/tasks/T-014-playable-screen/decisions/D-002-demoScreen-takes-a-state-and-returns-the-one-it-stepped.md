# D-002 - `demoScreen` takes a state and returns the one it stepped

**Date:** 2026-12-07

## The choice

`demoScreen({ state, commands, selected, viewport })` applies `commands` through `step` once, draws the result,
and returns `{ svg, state, controls, refused }`. The state it returns is the state after that step, so a caller
can chain presses without keeping its own copy. The old `{ map, ownership, turn }` shape stays as a wrapper
that builds a minimal state and delegates, so T-003's and T-007's tests keep passing unchanged.

## Why the caller's commands and not the screen's

The screen does not decide what a press means beyond the table in D-001; the engine decides whether it is legal.
Stepping inside the draw would make drawing a mutation, and the determinism rule (design D-003) would then mean
"the same draw call twice mutates twice". With the step inside `demoScreen` but driven by the `commands` it was
given, the same starting state and the same commands produce the same bytes, which is what A1's byte-identity
clause and the task's determinism rule both need.

## What "the same bytes" compares

The state *before* the call plus the command list. Two calls with the same pair draw the same bytes. A test
compares the drawn SVG strings, not the states, because a byte comparison of two objects would pass while the
screen drew something else.

## The refusals are returned, not swallowed

A command the engine refuses appears in `refused`, and the screen draws the state it had. A1's "without enough
money the command is refused and the drawn screen is byte-identical" is the same mechanism: refused means
nothing moved, and the bytes prove it.

## Revision 3: the ending is a parameter, not a field on the state

`demoScreen` also takes `result = null`, the ending `runMatch` reported (`{ winner, reason }`), and draws it in
the result panel when there is one. It is a parameter rather than a field on the state because the ending is the
harness's: the step limit belongs to `runMatch`, the state is the engine's, and putting a match result on the
state would let a caller hand the screen an ending the engine never reached. With `result: null` the screen
draws no ending, which is what every caller that is not showing a finished match wants.
