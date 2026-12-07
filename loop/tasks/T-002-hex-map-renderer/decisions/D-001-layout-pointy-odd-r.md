# D-001 - Pointy-top hexes in odd-r offset layout

Status: PROPOSED
Decided by: architect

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

    x = sqrt(3) * size * (q + r / 2)
    y = 1.5 * size * r

`size` is the centre-to-vertex radius. Width is `sqrt(3) * size`, height is `2 * size`, and
rows overlap vertically by `0.5 * size`, which is what makes hexes tile without gaps. The six
vertices sit at `60 * i - 30` degrees, `i = 0..5`: two of them at the top and bottom, which is
what "pointy-top" means.

Worked check, `size = 10`: tile `0,0` is at `(0, 0)`; its neighbour `1,0` is at
`(sqrt(3)*10, 0)` = `(17.3205, 0)`; its neighbour `0,1` is at `(sqrt(3)*5, 15)` =
`(8.6603, 15)`. The distance from `0,0` to `1,0` is 17.32, and to `0,1` is
`sqrt(8.6603^2 + 15^2)` = 17.32: all six neighbours are equidistant, which is the property the
layout has to have and the first thing the tests assert.

The inverse is the standard axial rounding: fractional `q = (sqrt(3)/3 * x - 1/3 * y) / size`,
fractional `r = (2/3 * y) / size`, then cube-round to the nearest hex. Rounding is the only
place a pixel becomes a tile, so it is tested from the centre and from six points inside every
tile on a generated map.
