# D-004 - A frame redraws only what moved, and finds it by `data-tile` alone

**Choice.** A frame updates the fills of the tiles whose owner changed in that step, the boundary paths of the nations
whose edge moved, and the band's path. The dirty set is looked up by **`data-tile` only** - it is `q,r` and never
changes - and the owner is read from the engine state, not from the attribute. `data-owner` is rewritten in the same
frame as the fill, so the attribute never disagrees with the picture, and A3 asserts that after every frame the
updated elements' `data-owner` equals the engine's owner for that tile.

**Refused.** Keying the lookup on `data-owner`, which revision 0's wording implied. It is the attribute that changes
value on exactly the tiles a frame is rewriting, so a selector keyed on it addresses the element by the property the
frame is about to change and the next frame's lookup for the same tile by its old owner finds nothing - a stale
attribute that is invisible in the drawing, because the fills would be right and only the bookkeeping wrong. Also
refused: a full redraw per frame, which the evidence script measures at 182,506 bytes and a median 13.953 ms at
393x852 on the state the page draws (`agents/muse/evidence/t017a-a4-baseline.mjs`), most of a frame's budget for a
change of a few tiles.

**Consequence.** The per-frame cost grows with the size of the change, not with the size of the board, and the
measurement for A4 states both numbers on the same state so the claim is checkable rather than asserted.
