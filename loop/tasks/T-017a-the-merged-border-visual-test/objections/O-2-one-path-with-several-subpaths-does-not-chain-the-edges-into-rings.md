# O-2 - one path with several subpaths is not one continuous edge unless the segments are chained into rings

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The plan says "all the boundary edges of one owner are emitted as one SVG path with several subpaths, so a
nation's border is a single continuous line across the tiles it owns, with no gaps and no doubled strokes at tile
joins" (`plan.md:23-25`), and D-001 repeats it (`D-001:3-4`, and its refusal of the per-tile alternative says the
joined path does not have the doubled strokes and hairline gaps). The "so" does not follow. Subpaths inside one
`<path>` are separate line runs: `stroke-linejoin` applies only between consecutive points of the same subpath, and
nothing joins the end of one subpath to the start of the next. If each boundary edge becomes its own subpath, every
vertex of the border is a cap-to-cap meeting, which is a hairline gap with `butt` caps and an overlap with `round`
caps, at every one of the border's vertices. That is the failure A2 names, and it is the exact failure D-001 claims
a single path avoids.

What makes it continuous is chaining: walking the segment set by shared endpoints into closed rings, one subpath per
ring. That is real work the plan does not mention, and it has to handle the cases the map actually has: a nation
with a hole (an enclave of another owner) is two rings, a nation split into two holdings is two rings, and the map
rim is a ring of its own with its own kind (`src/render/overlay.mjs:120-133` marks rim segments `kind: 'outer'`). A
plan that says "several subpaths" without saying "one subpath per closed ring, built by walking the segments" leaves
the hardest part of the outline undesigned, and the code round would most likely emit per-edge subpaths, pass a test
that counts elements, and show gaps on the owner's phone.

Evidence: `plan.md:22-27`; `D-001:3-4` and `D-001:8-10`; `src/render/overlay.mjs:107-133` (the segment list is
unordered and carries `a`, `b`, `kind`, `from`, `to`; nothing chains it); `acceptance.md` A2 ("no gaps or doubled
lines at tile joins").

Proposed fix: state the chaining in the plan and in D-001: walk the segment list by shared endpoints into closed
rings, emit one subpath per ring in one `<path>` per owner, and set `stroke-linejoin: round` (or `miter` with a
limit) so a vertex is joined rather than capped. Name the ring cases the map has: the outer rim, a hole, and a
second holding, each its own subpath. Add to A2's test the assertions that would catch the un-chained version: the
number of subpaths in a nation's path equals the number of rings the state's border actually forms, every subpath
closes (first point equals last), and consecutive points of a subpath are edge-adjacent, so an unordered or
per-edge emission fails rather than passes. A mutation for the test: emit per-edge subpaths and watch the subpath
count and the adjacency assertion both fail.
