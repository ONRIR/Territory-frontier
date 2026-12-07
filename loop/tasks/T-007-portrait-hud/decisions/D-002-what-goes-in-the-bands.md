# D-002 - what goes in the bands, and why that arrangement

**Decision.** In portrait the top band holds the strip, the rail, the nation card and the
leaderboard, with the toast under the leaderboard; the bottom band keeps the minimap and the action
bar where T-003 put them.

| Panel | Rectangle at 390x844 | What changed |
|---|---|---|
| strip | 0, 0, 390x60 | unchanged |
| rail | 0, 66, 28x228 | shortened: it now spans the top band, not the whole screen |
| card | 34, 66, 164x234 | moved up from the bottom band, widened from 160 to fill the space |
| leaderboard | 204, 66, 180x142 | widened from 128, height from D-001 |
| toast | 204, 214, 180x86 | moved up from above the minimap |
| minimap | 250, 650, 140x115 | unchanged |
| action bar | 35, 771, 320x73 | unchanged |

**Why this arrangement and not another.** It is the one that puts a band past the 90% A2 asks for
without growing a panel beyond what its content uses. Measured, band by band, with the panels as
they are after the change:

| Band | Covered |
|---|---|
| top | 93.3% (strip 23,400 + rail 6,384 + card 38,376 + leaderboard 25,560 + toast 15,480 of 117,000) |
| bottom | 33.7% (minimap 16,100 + action bar 23,360 of 117,000) |

The alternative - the card staying in the bottom band, the leaderboard and toast in the top - was
measured too: top 60.7%, bottom 73.8%. Neither band reaches 90% that way, so it satisfies A2 only
by naming both bands, and it leaves the leaderboard's column with a blank tail above the map, which
is the look O-8 objected to.

**What this does not do.** It does not move the map, the minimap or the action bar, and it does not
touch landscape. The card and the leaderboard keep their own internal layouts; only their rectangles
change, and both are wider than their minimums allow.
