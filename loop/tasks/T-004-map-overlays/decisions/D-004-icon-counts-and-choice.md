# D-004 - How many icons, and which tiles they stand on

Status: ACCEPTED - T-004-map-overlays reached DONE at candidate fc8ebc13, gate PASS (pass=117 fail=0, `loop/tasks/T-004-map-overlays/gate/gate-r1-main.log`)
Decided by: architect

One icon per tile would bury the map, and the first N tiles in map order would put every icon in a
corner of a nation's territory. So the counts are a fixed ratio of what a nation holds - one land
icon per 8 owned tiles, one sea icon per 3 coastal water tiles, one air icon per 12 owned tiles,
each at least one **when the set is not empty** and none at all when it is, because a nation with
no coast must not be given a sea icon - and the tiles are chosen by sorting the candidates on a
hash of `(seed, playerId, tile)`.

**A coastal water tile belongs to one nation.** A water tile can touch two nations' coasts at once,
so the coastal sets are a partition rather than a per-nation test: each water tile with an owned
neighbour goes to the nation with the most owned neighbours on it, ties broken by player id, and
one mark per hex follows from that. Without the partition two nations could both place a sea icon
on the same tile, and "the drawn set equals the expected set" would have two answers.

The ratios are measured, not estimated: the demo's two 40-tile nations have **3 and 7** coastal
water tiles - most of that map is land and both territories are inland - so one sea icon per six
would give one mark per nation, and one per three gives one and two. Land is 5 per nation and air
is 3.

A hash rather than a sequential pick is what makes the choice spread across the territory, and it
is what makes A3's second half true: a different seed produces different placements, while the same
seed produces the same ones however the ownership was built up. The seed defaults to the map's own
seed, so the page is stable without the caller passing anything.
