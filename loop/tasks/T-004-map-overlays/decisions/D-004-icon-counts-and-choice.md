# D-004 - How many icons, and which tiles they stand on

Status: PROPOSED
Decided by: architect

One icon per tile would bury the map, and the first N tiles in map order would put every icon in a
corner of a nation's territory. So the counts are a fixed ratio of what a nation holds - one land
icon per 8 owned tiles, one sea icon per 6 coastal water tiles, one air icon per 12 owned tiles,
each at least one when the nation has any - and the tiles are chosen by sorting the candidates on a
hash of `(seed, playerId, tile)`.

A hash rather than a sequential pick is what makes the choice spread across the territory, and it
is what makes A3's second half true: a different seed produces different placements, while the same
seed produces the same ones however the ownership was built up. The seed defaults to the map's own
seed, so the page is stable without the caller passing anything.
