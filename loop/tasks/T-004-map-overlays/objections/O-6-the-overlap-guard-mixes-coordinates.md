# O-6 - The label overlap guard compares shifted boxes with unshifted candidates

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: `nationLabels` keeps the boxes it has placed in screen pixels - it pushes `box: shifted`,
where `shifted` is the world box plus the camera shift - but builds each new candidate from
`tileCenter`, which is in world coordinates, and then asks
`placed.some((other) => overlaps(other.box, candidate))`. The two arguments are in different
coordinate spaces, so the comparison is offset by the screen shift: 12.4 pixels horizontally at
844x390 and 190 at 390x844 for the demo. With that offset the guard cannot see an overlap, and the
plan's placement step 3 - a box "clear of every label already placed" - is not implemented as
written, even though it is the only thing keeping two labels apart where containment alone would not.

Evidence: `src/render/overlay.mjs`, `nationLabels`: `const shifted = { x: box.x + dx, ... }` and
`placed.push({ ..., box: shifted, ... })` against `const candidate = { x: centre.x - w / 2, ... }`
from `tileCenter`, then `if (placed.some((other) => overlaps(other.box, candidate))) continue;`.
The shift is `viewport.width / 2 - camera.center.x`, which is 12.4 at the landscape camera and 190
at the portrait one for the demo, so the guard is inert at both.

What I could not show: an actually overlapping pair. A box must have all four corners on tiles its
own nation owns, and compact territories that do not interleave keep two such boxes apart, so the
demo and the fixtures I built all come out disjoint with or without the guard. That is why this is
minor and why no test in the round fails: the defect is real in the code and invisible in the
drawing so far. It becomes visible with interleaved territory or a third nation sharing a border,
which is where the map is heading.

Proposed fix: keep one space. Either push the unshifted box into `placed` and shift only when
building the label's output, or build candidates already shifted and compare shifted with shifted -
the first is smaller. Then add the fixture that would have caught it: two nations whose territories
interleave enough that the second nation's first acceptable box overlaps the first nation's, asserting
`flagged === 0` and disjoint boxes, and confirm it fails with the comparison left as it is.
