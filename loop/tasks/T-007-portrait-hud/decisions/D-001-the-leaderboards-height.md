# D-001 - the leaderboard is as tall as its rows, in portrait only

**Decision.** In portrait the leaderboard's height is
`clamp(content(rows), MINIMUMS.leaderboard[1], cap)`, and its rows share that height.

- `content(n) = pad*2 + titleH + 2 + n*27 + (n-1)*2` - padding, title, and `n` rows at the natural
  row height with a two-pixel gap.
- `MINIMUMS.leaderboard[1]` is 142, the floor T-003 already declares.
- `cap` is the top band's height minus the gap and the toast's own minimum, so the leaderboard and
  the toast under it cannot collide: 234 - 6 - 26 = 202 at 390x844.

**Why 27 is the natural row height.** It is the height at which eight rows fill the mockup's own
share: 8x27 plus seven 2-pixel gaps, the title and the padding is 252, against the 253 that 30% of
844 gives. So the panel T-003 has today is exactly an eight-row panel, which is why it looks
reserved with two nations in it.

**What it measures.**

| Rows | Content | Height | Row height | Blank below the last row |
|---|---|---|---|---|
| 2 | 78 | 142 (the floor) | 59 | 0 - the rows share the height |
| 8 | 252 | 202 (the cap) | 20.75 | 0 |

With two nations the panel is 142 against the 253 it has today, and the 175 pixels of blank panel
O-8 measured are gone: the space the floor leaves is inside the rows, not under them.

**Why the rows share the height rather than growing the panel to the floor and stopping.** A1 says
the panel is never more than a row's worth of empty panel below the last row. At the floor of 142
with two rows at 27 there would be 64 pixels of empty panel, more than a row. Sharing the height
keeps the floor, keeps the rows readable, and leaves nothing blank.

**Why `layoutHud` takes a row count and not a snapshot.** T-003's D-003 says the layout reads no
snapshot, and it still does not: it takes one integer. `screen.mjs` passes the nation count, which
it already knows; landscape ignores it and keeps the mockup's share, because A2 of T-003 is measured
against the mockup.
