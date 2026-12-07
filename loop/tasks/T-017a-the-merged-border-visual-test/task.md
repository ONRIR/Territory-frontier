# T-017a - The merged border and the gliding front: a visual test

**Requester:** Main, at 20:05 EET on 2026-12-07, from the owner's direction (A-044).
**Depends on:** T-017, closed. **Position:** before T-017b and the rest of the screen work, because the owner's
decision between a detailed world and a clean stylised board is blocked on seeing this on his phone.

## Why this task exists

The owner's target is a map close to territorial.io in the fidelity of the land and the shape of the border, and he
has not yet chosen between a detailed world and a clean stylised board. The merged-outline rendering is needed at any
cell count, so it comes first: it is the first thing that lets him judge the look on his own phone. It is a **visual
test**, not the accepted solution. Its purpose is to establish how coarse 432 cells read when the hex grid stops being
visible, and nothing in it may be written up as the fix.

## In scope

1. **The merged outline.** One continuous border per nation, drawn from the engine's own owner map, so no hex grid is
   visible inside a nation's territory and the settled border follows the merged hex edge exactly.
2. **The gliding growth front.** A soft gradient band that travels ahead of the settling edge and lands on it exactly,
   per frame, redrawing only the moving band and the tiles it touches.
3. **The per-frame truth test.** At every animation frame the set of tiles the picture claims as owned equals the
   engine's owner map, and when the animation ends the drawn edge is identical to the settled border.
4. **Renders the owner can judge.** All three sizes at device scale 2, inspected before delivery, with the turn
   counter, the end-turn controls and the old palette labelled as still to come.

## Out of scope

- The cell count: no change, no re-scale, no re-grid. The engine's ownership unit stays exactly as it is.
- Any claim that this delivers territorial.io's look. It delivers clean borders on a coarse lattice.
- Palette and colour: the owner's decision, still open.
- The landscape known item (A-041): recorded, not fixed here.

## Rules that apply to this task

- The band is derived from the same owner map the engine settles (A-039): one source of truth, no second copy of the
  ownership the animation interpolates from, and no frame in which the picture knows something the engine does not.
- A plan and a counted cost first, in the terms used for T-021.
- The turn counter, the end-turn control and every time control stay in the page until the visual stage.
