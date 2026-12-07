# D-004 - A frame redraws only what moved

**Choice.** A frame updates the fills of the tiles whose owner changed in that step, the boundary segments of the
nations whose edge moved, and the band's path. Everything else stays in the SVG, found by the `data-tile` and
`data-owner` attributes the drawing already carries.

**Refused.** A full redraw per frame. It is measured today at 42.9 ms and 216,174 bytes at 393x852, which is most of a
frame's budget for a change of a few tiles, and the direction document names that cost as the reason the front cannot
be drawn that way.

**Consequence.** The per-frame cost grows with the size of the change, not with the size of the board, and the
measurement for A4 states both numbers side by side so the claim is checkable rather than asserted.
