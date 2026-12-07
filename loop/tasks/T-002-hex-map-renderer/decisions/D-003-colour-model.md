# D-003 - Two colour layers: terrain, then owner

Status: ACCEPTED - T-002-hex-map-renderer reached DONE at candidate 2903b7f9, gate PASS (pass=77 fail=0, `loop/tasks/T-002-hex-map-renderer/gate/gate-r1-main.log`)
Decided by: architect

The design document gives six terrains (mountains, forest, desert, plains, river, island/water)
and its map section calls territory "the heart of the game", so a player has to be able to read
both "what is this land" and "whose is it" from one screen.

    fill = owner's colour if the tile is owned, else the terrain's colour
    stroke = a darkened terrain colour, so terrain stays legible inside an empire

Terrain colours are fixed constants, one per terrain in `TERRAINS`, chosen to be distinguishable
from each other and dark enough that white text would sit on them later. Player colours are a
fixed palette of eight, assigned by the player's index in the *sorted* list of player ids, not by
hash: the same set of players always gets the same colours, and two players never share one while
the count is eight or fewer.

The ninth and later players repeat the palette: `playerColor` takes the index modulo eight, so
the ninth player in sorted order gets the first player's colour. That is stated here rather than
hidden, and A8 asserts it, because a deterministic repeat is a rule a later client can work
around (an outline, a pattern, a label) and a colour that changes between runs is not.

The terrain and the owner are also written into each shape as `data-terrain` and `data-owner`,
so "an owned tile still knows what it is" is a property the tests can check, and so a later
client can restyle without the scene builder changing.

Colour is data, not drawing: `palette.mjs` returns strings, and nothing in it knows about SVG.
