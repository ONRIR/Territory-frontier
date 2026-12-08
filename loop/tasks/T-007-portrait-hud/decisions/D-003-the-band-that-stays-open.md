# D-003 - the band that stays open, and why

Bands named: bottom

**Amended by T-017's D-006.** The bands the map leaves are now the bands of the rectangle the map is DRAWN at,
because the map is centred inside its own band instead of sitting where the fit put it. Both bands are still open:
the top band is 87.8% covered rather than 90%, and D-006 names the 51.5px the toast's own height leaves in the right
column as the reason; the bottom band is unchanged and still holds the minimap and the action bar against a band
that is wider than they are. The measurements below are the record of the bottom band when nothing covered it.


**The decision.** Of the bands the map's contain-fit leaves at 390x844, the bottom band is not
covered by chrome to the 90% A2 asks for, and it is left that way deliberately. It is the only band
named here.

**Measured.** The band is 390 x 300.82 - 117,318 square pixels - between the map's lower edge and the
bottom of the screen. The minimap and the action bar cover 39,460 of it, 33.6%. The two side bands
are 8 x 242.37 = 1,939 square pixels each, both under A2's 2000-pixel threshold, so neither is a band
A2 counts; the margin is 61 pixels. The top band is 94.7% covered and is not named.

These numbers come from the fit, not from this record: the A2 test derives the bands with
`mapBands` from the rectangle `fitCamera` and `fittedMapRect` give, and compares the set named on the
line above with the set it measures.

**Why it is left open rather than filled.** Three reasons, in the order they decided it:

1. **The map's lower edge needs air.** The fitted map ends at 543 and the action bar begins at 771.
   A panel filling that space would sit directly under the map's last row of tiles, which reads as
   the map being cut off by chrome rather than composed on the screen.
2. **Nothing left in the composition belongs there.** The panels that could fill it are the card and
   the toast, and both belong beside the leaderboard, where they are read: the card is the selected
   nation's numbers and the toast is what just happened, and the top band is where the eye goes for
   both. Moving them down was measured: the top band falls to 60.7% and the bottom rises to 73.8%,
   so neither band reaches 90% and the screen gains nothing.
3. **The thumb line is the action bar.** The bottom of a phone screen is where the controls belong,
   and it is the one place a panel must not grow into.

**What would change the decision.** A panel that belongs under the map - a log, a chat, an order
strip - would fill the band. That is new data and new panels, both of which this task's out-of-scope
list rules out.

## Correction after T-017b: the top band is covered now, so it is no longer named

`tests/unit/hud-layout.test.mjs` asserts that the set named above is exactly the set of bands that are not covered, and
T-017b's taller action strip changed one of them. The strip is one row of 30 pixels taller in each orientation (its last
row is the send control's), the panels' bottom edge moved down with it, and the map - fitted to the whole screen and
centred inside its band - moved down by 15 pixels rather than 30. The space above the map that the chrome did not cover
was 10.5% of the top band at 390x844 and is now **8.1%**, so the top band clears the 90% the test asks for and is
covered by chrome. Measured at the three sizes: top 0.9186 at 390x844, 0.9158 at 393x852, 0.9305 at 360x800; bottom
stays open at 0.6006, 0.5981 and 0.6348, which is the band this decision was written about.

So the named set is `bottom` alone. Nothing about the decision itself changes - the bottom band is still the one that
stays open - and this is a correction of a stale list rather than a new decision. Recorded here rather than silently
dropped, because a record that names a band that is now covered is a record a reader cannot check.
