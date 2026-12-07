# T-014 - The playable screen: the controls command, and the panels show real state

**Requester:** the orchestrator operator, on the owner's instruction (RUN-002).
**Depends on:** T-008 to T-013 (the state it commands and shows).

## Goal

Turn the screen from a picture into the game's face: the build buttons and the action bar issue real
commands, the next-turn control runs exactly one step, and the strip, the card and the leaderboard read
the real state instead of the demo's numbers - including the two fields `src/ui/snapshot.mjs` still
marks PLACEHOLDER.

## Where this comes from

The UI sections of the design document (the top bar, the side menus, the region panel and the build
menu - sections 4.1 to 4.5 of the movement and interface document) as the screen already draws them,
section 19 (the final shape of the product), and T-003's HUD, which built every panel and every hit
rectangle this task now gives meaning to.

## In scope

1. A command path the page and the tests both call: `demoScreen` (or a sibling export) takes the
   commands for one step, applies them through T-011, and draws the result. The committed page carries
   no script, so a control is a hit rectangle plus a function, and the test asserts both.
2. The build buttons build the building whose id they carry, on the selected tile, through the
   economy's spending rule; the action bar's expand takes the selected tile; the next-turn control runs
   exactly one step.
3. The snapshot reads the real state: no field marked PLACEHOLDER remains, and every number the screen
   draws has a source in the state it was given.

## Out of scope

- Touch gestures, drag, zoom and pan: the camera is T-002's and this task does not move it.
- Animation, sound and artwork.
- Anything the design document puts after the prototype: diplomacy, navy, air, the editor, accounts.

## Rules that apply to this task

- Every criterion that says a panel shows something says it is a drawn text element with that content,
  found in the SVG - not a rectangle in the right place.
- Every criterion about arrangement asserts that every box of every panel is inside its own panel, not
  only inside the viewport, at both viewports. That is the check T-007's O-1 cost us four rounds to
  learn.
- No placeholder inside a formula or a panel: a value the state does not have is not printed.
- Determinism: the same state and the same commands draw the same bytes.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites
the tests it ran.

## Why this id

Last in RUN-002: it needs every system before it, and it is the only task whose result cannot be
proved in Node alone, so it goes where the model is already sound.
