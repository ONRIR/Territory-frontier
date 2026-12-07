# O-1 - the merged outline rebuilds boundaries() and leaves the border the page already draws in place

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The plan's rule for a boundary edge ("each of its six edges is a boundary edge when the neighbour across that
edge is missing or belongs to a different owner", `plan.md:22-23`) is the rule `boundaries()` already implements,
already reads from the engine's owner map, and is already pinned by three tests. Writing it a second time in the
drawing layer is a second implementation of one rule, which is the drift A-039 forbids, and the duplication is not
harmless: `boundaries()` carries a deduplication rule the plan does not mention (it follows only the three of a
tile's six directions whose neighbour has a higher (q, r), so an internal edge is emitted once and never twice,
`src/render/overlay.mjs:74-76` and `:107-116`). A second scan that omits that rule emits every internal edge twice
and draws exactly the doubled border A2 forbids.

The bigger half of the problem is what the plan does not say. The page already draws a border today:
`src/ui/screen.mjs:253-266` builds the overlay with `buildOverlay` and hands it to `drawScreen` as `overlayToSvg`,
and `src/render/overlay-svg.mjs:80-81` renders every boundary segment as its own `<line>` element. So on the
candidate's own reading of the code, a nation's border is already drawn once per differing-owner edge, and the plan
adds a merged path on top of it without saying whether the lines go away. If they do not, the picture carries the
border twice, once as 30-odd lines and once as one path, and A2 fails on the rendered picture.

The plan's own A2 test would not catch it, which is why this is an objection and not a note. The test counts
"stroked path elements" (`plan.md:61-62`); the surviving border is `<line>` elements, so the count equals the number
of nations while a doubled border is drawn underneath. That is the vacuity shape this loop keeps hitting: an
assertion whose filter excludes the thing it was written to catch.

Evidence: `plan.md:22-27` (the edge rule, and "one path per nation" as the only border the plan knows about);
`plan.md:61-62` (the A2 test counts path elements); `src/render/overlay.mjs:107-116` (the same rule, with the
higher-key deduplication documented); `src/render/overlay.mjs:403` (`buildOverlay` calls `boundaries()`);
`src/render/overlay-svg.mjs:80-81` and `:131-140` (`borderLayer` emits one `<line>` per segment, into a group whose
`data-segments` attribute counts them); `src/ui/screen.mjs:253-266` (the page draws that overlay); `D-001:3-4` (the
choice is stated in terms of "the tile edges whose neighbour across them is missing or of a different owner", i.e. a
fresh scan, with no mention of the existing function).

Proposed fix: build the merged path from `boundaries()`'s own segment list instead of scanning the tiles again, and
say so in D-001. Keep `boundaries()` and `tests/unit/overlay-borders.test.mjs` exactly as they are, so T-004's A1
stays met and the one rule keeps one implementation and one set of tests. Say in the plan and in a decision that the
merged path replaces `borderLayer`'s per-segment border in the page (the `<line>`s go, the path stays), and add to
A2's test the assertion that the picture contains no stroked `<line>` border at all and that the overlay group's
`data-segments` count is not the border, so removing the old border is caught if a later round puts it back. If the
Architect would rather keep the overlay's lines as the only border and drop the merged path, that is also a
coherent answer, but then D-001 has to say so and A2's "one continuous edge with no doubled lines" has to be met by
the lines, which the three existing tests already show it is not.

## Architect response

Accepted, both halves. The outline is now built from `boundaries()`'s own segment list and the plan says so
(`plan.md`, "The merged outline, built from `boundaries()`"), and `boundaries()` and
`tests/unit/overlay-borders.test.mjs` are named as untouched, so T-004's A1 stays met and the deduplication rule stays
where it is (`src/render/overlay.mjs:74-76`, `:107-116`). The plan and D-001 now state that the merged path
**replaces** `borderLayer`'s per-segment `<line>` border in the page, and that no `<line>` border survives anywhere -
not for the nation edges and not for the rim, which keeps its own treatment as a path.

The A2 test you called vacuous is rewritten as an ordered list whose first assertion is the one that catches the
doubled border: the count of `<line>` elements in the page's border group is zero. The stroked-path count comes third,
after it, and no longer stands alone.

Evidence that the doubling was real and is now measured rather than assumed:
`node agents/muse/evidence/t017a-a4-baseline.mjs` at commit `367ecb2` reports `"lines": 256` and `"paths": 45` on the
state the page draws, so the per-segment border is 256 elements today and the assertion has something to fail on.

## Reviewer resolution

Resolved in revision 1, and the fix is in the record rather than in an explanation. `plan.md` ("The merged outline,
built from `boundaries()`") and D-001 build the outline from the segment list `boundaries()` already returns and name
`boundaries()` and `tests/unit/overlay-borders.test.mjs` as untouched, so one rule keeps one implementation and T-004's
A1 stays met. The merged path replaces `borderLayer`'s per-segment border, and A2's first assertion is the one that
catches a doubled border: the count of `<line>` elements in the page's border group is zero. I checked that the
assertion has something to fail on: `node agents/muse/evidence/t017a-a4-baseline.mjs` reports `"lines": 256` on the
state the page draws, which I re-ran myself at the candidate. The code round's A2 test is what proves the emission;
the record that this objection was about is fixed now.
