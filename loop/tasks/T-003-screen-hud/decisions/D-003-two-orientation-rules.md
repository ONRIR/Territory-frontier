# D-003 - Two orientation rules, not one table scaled

Status: PROPOSED
Decided by: architect

Landscape (844x390) uses the mockup's shares directly: strip 7.7% of the height, rail 4.2% of the
width, leaderboard 11.8% by 30%, action bar 35% by 8.6%, minimap 12.5% by 13.6%, card 22% by 25%,
toast 20% by 6%. A2 is asserted there, because that is the viewport it names.

Portrait (390x844) cannot use them. An 11.8% leaderboard is 46 pixels wide and an 8-row
leaderboard with a swatch, a name and a value does not live in 46 pixels; an 8.6% action bar is 73
pixels tall, which is a fifth of the screen for five buttons. So portrait applies the same shares
with a minimum size per panel and a strip that wraps into two rows - title, turn indicator and the
three controls on the first, the six chips on the second - and the bottom panels stack above each
other instead of sharing a line.

A3 asks for invariants in portrait, not proportions: every panel inside the viewport, no two
overlapping, map area positive. Those are asserted at 390x844 for every panel, so portrait is
checked as hard as landscape even though it is not the mockup's shape.

The minimums are named in `layout.mjs` as a table with a comment per panel, so the next person can
see why 128 pixels is the leaderboard's floor rather than finding a magic number.
