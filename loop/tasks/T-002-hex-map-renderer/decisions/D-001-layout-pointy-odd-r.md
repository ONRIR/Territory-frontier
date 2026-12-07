# D-001 - Pointy-top hexes in odd-r offset layout, with vertices from an integer lattice

Status: ACCEPTED - T-002-hex-map-renderer reached DONE at candidate 2903b7f9, gate PASS (pass=77 fail=0, `loop/tasks/T-002-hex-map-renderer/gate/gate-r1-main.log`)
Decided by: architect
Revised: round 1, for O-2 - the vertex formula is now derived from the corner's integer index

T-001 fixed the coordinate system: axial `(q, r)` keys, and `toOffset` mapping to an odd-r
offset grid where odd rows are shifted right. The renderer has to agree with that or every
saved map would draw skewed, so the layout is derived from `toOffset` rather than chosen:

    col = q + (r - (r & 1)) / 2
    row = r

Odd-r offset in the usual horizontal layout places a hex at

    x = sqrt(3) * size * (col + 0.5 * (row & 1))
    y = 1.5 * size * row

and substituting `col` and `row` gives the axial form directly, with no offset conversion in the
hot path:

    centre x = sqrt(3) * size * (q + r / 2)
    centre y = 1.5 * size * r

`size` is the centre-to-vertex radius. Width is `sqrt(3) * size`, height is `2 * size`, and
rows overlap vertically by `0.5 * size`, which is what makes hexes tile without gaps.

## Vertices come from the corner's integer lattice, not from the centre

A corner is computed from integers only:

    x = (sqrt(3) / 2) * size * ((2q + r) + a)
    y = size * (3r + b) / 2

for the six pairs `(a, b)` in this fixed order:

    (1, -1)  (1, 1)  (0, 2)  (-1, 1)  (-1, -1)  (0, -2)

`(2q + r + a)` and `(3r + b)` are integers, and two tiles that meet at a corner produce the
*same* two integers for it - tile `(0,0)`'s `(1,-1)` corner and tile `(1,-1)`'s `(0,2)` corner
are both `(2*0+0+1, 3*0-1) = (1,-1)` - so both sides evaluate the same expression and the
resulting doubles are bit-identical. That is the guarantee A2 asserts, and it is a guarantee
about the formula, not about floating point luck.

Computing a vertex as "the tile's centre plus a constant offset" does not give that: the two
sides compute `centreA + offsetA` and `centreB + offsetB`, which are mathematically equal and
differ in the last bits. Measured over every neighbour pair on a 13x13 block, that form gives
157 of 456 pairs with two bit-identical shared corners; the lattice form gives 456 of 456.

The radius follows from the same integers: the corner's offset from the centre is
`((sqrt(3)/2) * size * a, size * b / 2)`, whose length is `size * sqrt(3a^2 + b^2) / 2`, which is
`size` for all six pairs because `3a^2 + b^2 = 4` for each of them. So "all six vertices are at
the hex radius" is a property of the six pairs, and A1 checks it with a tolerance only because
the square root is evaluated in floating point.

## The inverse

Fractional `q = (sqrt(3)/3 * x - 1/3 * y) / size`, fractional `r = (2/3 * y) / size`, then
cube-round to the nearest hex. Rounding is the only place a pixel becomes a tile, so it is
tested from the centre and from six points inside every tile on a generated map.
