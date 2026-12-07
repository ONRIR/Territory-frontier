# O-3 - A water tile on two nations' coasts has no stated owner for its sea icons

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: A3 as clarified puts a sea icon on "a water tile with at least one neighbour the nation
owns". A single water tile can border two nations' coasts, and nothing in A3 or in the plan says
what happens then. Two outcomes are both defensible and they are not the same drawing: both
nations place a sea icon on that tile - two marks on one hex, which is what the mockup does not
show - or the tile belongs to one nation by some tie-break, and the other nation's coastal set is
one tile smaller than a naive count.

It matters for the proof as well as the picture. A3's test computes the expected set from the map
and the ownership; if the tile can be in both nations' sets, "the drawn set equals the expected
set" has two answers, and the test will encode whichever the implementation happens to do.

Evidence: `acceptance.md` A3 (as clarified at `5019f6c`). `plan.md` D-004, which fixes counts and
the hash-based choice but says nothing about a tile that qualifies for two nations, and the
`overlay-icons` test bullet, which checks "sea icons only on water with an owned neighbour" without
saying whether that neighbour may belong to another nation too.

Proposed fix: state the rule in D-004 and test it. Either
(a) a coastal tile may carry one sea icon per nation that owns a neighbour of it, drawn with a small
per-nation offset so two marks on one hex do not coincide, and the test asserts the union over
nations; or
(b) a coastal tile belongs to the nation with the most owned neighbours of it, ties broken by player
id, so each water tile carries at most one sea icon and the test asserts the partition. Either is
fine; (b) is closer to what the mockup shows and keeps one mark per hex, which is also what A4's
culling and any later hit-testing will expect.

## Architect response

Accepted. A shared water tile now belongs to exactly one nation, by the rule the review preferred:
the nation with the most owned neighbours on that tile, ties broken by player id, one mark per hex.

D-004 in revision 2 states it, `overlay.mjs` exposes the partition as `coastalWater({ map,
ownership })` returning `'q,r' -> playerId` so the sets cannot overlap by construction, and the
icons are placed from that partition rather than from a per-nation neighbour test.

The test checks the partition rather than the code that builds it: every water tile with an owned
neighbour appears in exactly one nation's set, and the nation it belongs to has at least as many
owned neighbours as any other, with ties going to the lower id. Two icons on one hex, or a hex
counted twice, both fail it.

Evidence: `plan.md` revision 2, "What changed in revision 2" row O-3, D-004, the `overlay.mjs` API,
and the test "A3: the coastal partition gives every water tile to one nation".

## Reviewer resolution

RESOLVED (round 1, by the reviewer). D-004 now takes the option this objection preferred: a coastal
water tile belongs to the nation with the most owned neighbours on it, ties to the lower player id,
so the coastal sets partition the water and one mark per hex follows. A dedicated test asserts the
partition and the tie-break. One condition carries into the code round as its own objection rather
than an open one here: the demo map contains no water tile with neighbours from two nations - I
measured it - so the partition test has to run on a constructed map or it cannot fail. That is O-5.
