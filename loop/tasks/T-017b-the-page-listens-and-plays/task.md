# T-017b - The page listens and plays

**Requester:** the orchestrator operator (Main), at 18:12 EET on 2026-12-07, from the owner's own outside review
of `demo/index.html`.
**Depends on:** T-014 (the screen and the controls it already builds), T-017 (the three sizes the press is tested
at). **Position: behind T-017, ahead of T-018.**

## Why this task exists

The page draws a game and does nothing when it is touched. Checked on origin before writing this: `grep -rn
'pointerdown\|pointerup\|onclick\|addEventListener\|touchstart' src demo/index.html` returns nothing, so there is
no handler of any kind in the page or the modules behind it. The owner's reviewer said the same thing and was
right.

The gap is the wiring and only the wiring. The hit geometry and the commands already exist: `src/ui/screen.mjs`
builds `controls` as `{ id, rect, command }` for every hit id it draws (`:141-149`, returned at `:208`), from the
one list of controls at `:127`, and `step` already applies a command and returns the new state and its outcomes.
Nothing in the engine needs to change for the page to be playable.

## In scope

1. **A press dispatches the command the rectangle carries.** A press inside a hit rectangle reads that rectangle's
   id, finds the matching entry in `controls`, and applies its command through `step`; the page then redraws from
   the new state. No second geometry and no coordinate table in the page: the rectangles the screen already draws
   are the ones a press is tested against.
2. **End turn, build and expand all work from the page**, each proved by a press: the turn advances, a build lands
   on the selected tile, an expand takes the tile, and a command the rules refuse leaves the drawing unchanged
   apart from the turn the step advances and reports the refusal.
3. **One feature, and it can be switched off.** A single switch disables the wiring, and with it off the page draws
   exactly the bytes it draws today at the same state and viewport - byte for byte - so the change is additive and
   can be turned off without a revert.
4. **Proved by a press, not by argument.** The test presses at a rectangle's centre and asserts what happened; it
   must fail when the handler is removed.
5. **A send control on the main screen.** One control, drawn from the same list as every other control, that
   dispatches the exact-count `recruit` or `move` command the engine already has. Both of the owner's reference
   games put a send control on the main screen, no record designed ours, and the owner's ruling of 20:31 on
   2026-12-07 put it here rather than in the real-time arc: it is not deferred.
6. **The chips tell the truth about what the game has.** `SHIPS` and `PLANES` draw numbers for forces the game
   cannot build (`src/ui/snapshot.mjs`, `CHIP_RESOURCES`). They are dropped, or drawn with the label that says
   they are planned, and the resources the settlement actually charges - food, iron, minerals, oil, energy,
   uranium, research - are shown where the owner can read them. A display change only: no engine rule moves, and
   naval and air stay in T-022.

## The amendment to A3 and A5, and why it was needed

**Main amended A3 and A5 at 02:36 on 2026-12-08**, and the wording is the reviewer's own from
`reviews/R-3-plan.md` and `objections/O-8`, used verbatim rather than paraphrased. Neither the architect nor the reviewer
may edit this file, and both criteria are the requester's words, so the amendment is recorded here with its reason.

**A3 was written before the send control's route was chosen.** It asked for a byte-for-byte match with the drawing at this
task's base commit, which was true of the wiring change on its own and stopped being true the moment D-001 chose a taller
strip: a taller strip is drawn from the same state and viewport as a different screen, and the difference is not the send
control's own elements - the strip's height, the rail's height, the rail's and the leaderboard's y and the map frame all
move. **The intent is preserved as a named diff rather than a byte-for-byte match that could never be true**: A3 now
requires the same bytes with the switch on and off, and a diff against the base-commit golden that is exactly the send
control's elements and those five named fields, failing on anything else. A5's permitted differences gain the same
layout change, named the same way, for the same reason.

## Out of scope


- **Any palette or colour change.** `PLAYER_COLORS`, `BACKGROUND` and the panels' colours are untouched. The owner
  has not asked for a palette change, his stated taste elsewhere is strong and dark, and colour is his decision.
- A new panel, a new arrangement, zoom, pan or a crop. The send control in item 5 and the chip and resource
  change in item 6 are the only additions this task makes to the page.
- The economy, the AI, or the renderer's drawing rules.
- Anything announced to the owner as released before he has tried it on his own phone.

## Rules that apply to this task

- The press path uses the rectangles the screen draws. A page that carries its own copy of the geometry is a
  second source of truth and is not this task.
- The test presses. A test that calls the handler directly proves the handler exists, not that a finger reaches it.
- With interaction off, the bytes are unchanged - that is the check that nothing else moved.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the presses
it ran.
