# D-003 - Two colour layers: terrain, then owner

Status: PROPOSED
Decided by: architect

The design document gives six terrains (mountains, forest, desert, plains, river, island/water)
and its map section calls territory "the heart of the game", so a player has to be able to read
both "what is this land" and "whose is it" from one screen.

    fill = owner's colour if the tile is owned, else the terrain's colour
    stroke = a darkened terrain colour, so terrain stays legible inside an empire

Terrain colours are fixed constants, one per terrain in `TERRAINS`, chosen to be distinguishable
from each other and dark enough that white text would sit on them later. Player colours are a
fixed palette of eight, assigned by *sorted player id*, not by hash: the same set of players
always gets the same colours, and two players never share one while the count is eight or fewer.
Beyond eight the palette repeats, which is documented rather than hidden - a deterministic
repeat is better than a colour that changes between runs.

The terrain and the owner are also written into each shape as `data-terrain` and `data-owner`,
so "an owned tile still knows what it is" is a property the tests can check, and so a later
client can restyle without the scene builder changing.

Colour is data, not drawing: `palette.mjs` returns strings, and nothing in it knows about SVG.
