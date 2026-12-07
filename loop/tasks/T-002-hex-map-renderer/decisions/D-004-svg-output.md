# D-004 - The output is an SVG string, and it is byte-comparable

Status: ACCEPTED - T-002-hex-map-renderer reached DONE at candidate 2903b7f9, gate PASS (pass=77 fail=0, `loop/tasks/T-002-hex-map-renderer/gate/gate-r1-main.log`)
Decided by: architect

The renderer's observable output is a string. `toSvg(scene)` returns

    <svg xmlns="http://www.w3.org/2000/svg" width="844" height="390" viewBox="0 0 844 390">
      <rect x="0" y="0" width="844" height="390" fill="#0b1020"/>
      <polygon points="..." fill="#..." stroke="#..." data-tile="0,0" data-terrain="plains" data-owner="-"/>
      ...

Three rules make it comparable byte for byte, which is what A9 measures:

1. **Fixed attribute order** - `points`, `fill`, `stroke`, `data-tile`, `data-terrain`,
   `data-owner`, always in that order, always present, an unowned tile carrying `-`.
2. **Two decimals** on every number, via a formatter that also normalises `-0` to `0`, so no
   platform's `Number#toString` decides what the bytes are.
3. **Integer sort order** on the shapes: row, then column, computed from the tile's offset
   coordinates. Nothing depends on `Map` iteration order or on the order tiles were claimed.

A string is the smallest thing that is both testable without a browser and useful inside one:
`demo/index.html` assigns it with `innerHTML`, and a later client can hand the same scene to
PixiJS instead. SVG over canvas because a canvas draw call sequence can only be verified by
running a browser, and this loop's gate has no browser.
