# T-002 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only
after verifying it. Every box needs at least one test that would fail without the work.

## Geometry

- [ ] **A1** Every tile's polygon has exactly six vertices, all at the same distance from the
      tile's centre (the hex radius), and the six are distinct.
- [ ] **A2** Two adjacent tiles share exactly two vertices, with identical coordinates, and no
      two distinct tiles' polygons overlap: the centre of each tile is inside its own polygon
      and outside every neighbour's.
- [ ] **A3** The pixel mapping round-trips: for every tile on a generated map, the pixel at that
      tile's centre maps back to the same tile, and so does any point strictly inside its
      polygon.

## Viewport and camera

- [ ] **A4** `fitViewport` fits the whole map inside a given screen size without clipping, for
      phone landscape, phone portrait and desktop sizes, and the fitted map fills at least half
      of the smaller dimension.
- [ ] **A5** Culling is exact: the tiles the scene draws are exactly the tiles whose polygons
      intersect the visible rectangle, checked against a brute-force scan of every tile, at
      several cameras and zooms.
- [ ] **A6** Zooming out to fit a 40 by 40 map draws every tile; zooming in draws a strict subset
      whose size grows with the zoom, within a factor of two of the area ratio.

## Colour

- [ ] **A7** Every terrain the map module can produce has a colour, the six design terrains are
      all covered, every colour is a valid `#rrggbb` string, and no two terrains share a colour.
- [ ] **A8** An owned tile is drawn in its owner's colour and an unowned tile in its terrain's
      colour; two players have distinct colours; the overlay applies to exactly the tiles that
      are owned and to no others.

## Output

- [ ] **A9** The same map, ownership, camera and viewport produce a byte-identical SVG string,
      twice in a row and after rebuilding the ownership in a different insertion order; a
      different seed produces a different string.
- [ ] **A10** The draw list is ordered deterministically - by row, then column - regardless of
      the order tiles were claimed, and every entry names the tile it draws.
- [ ] **A11** `demo/index.html` loads with no network: it imports only files that exist in this
      repository and references no remote script, style, font or image.
