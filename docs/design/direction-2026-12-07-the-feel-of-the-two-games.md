# The feel of the two games: the owner's direction, and the ruling on the grid

**Date:** 2026-12-07.
**Attribution:** the owner's direction, relayed by Main (the orchestrator operator) at 18:29 EET on 2026-12-07, from
his own message. The wording below is Main's summary of what he sent; the original is his message in the
conversation, and this document does not paraphrase it into a specification of its own.

## What he asked for

The game should be from the same family as the two browser territory-conquest games he named, not merely inspired
by them. A player who knows those games should feel the same movement, combat and arithmetic, with our own wider
systems on top and our own identity.

The order is his: **the engine first** - movement, combat, expansion - then the extra systems, then decoration and
menus last.

The systems he listed for one unified engine:

- expansion by sending a **share of your force** at neutral land;
- an attack that picks a target, computes strength and moves a front;
- defence where troops, fortifications and terrain change the losses;
- land, sea and air directions;
- movement with paths, destinations and speeds;
- weapons with range, power, cost and upkeep;
- supply and fuel changing how well troops fight;
- occupation that changes ownership and is then administered.

His own additions beyond the two games:

- an **air layer**: fighters, bombers, recon, interception;
- a **deeper naval layer**: fleets, landings, blockade, sea lanes;
- **occupation and administration**: client governments, resistance, independence, annexation;
- **drawing on the map**: arrows, front lines and custom marks.

## What is already ours, so nothing is rebuilt

Expansion with a distance, terrain and resource cost; ownership; supply; land combat; buildings; the economy; an AI
nation; recruit and move with speed and range; a step engine with a command log. The gap is not that these systems
do not exist. It is their feel.

## The ruling: the hex grid stays

He asked directly whether the grid should be thrown away for squares or fine land tiles, closer to those games.
**No.** The reasons, in the order they were given:

1. **The feel he is describing comes from three rules we do not have, not from the shape of a tile:** real time
   instead of one player ending a step at a time; sending a percentage of your force instead of an exact count; and
   forces growing with territory and resources over time. Each of the three is a rule change, and each is
   reachable on the grid we have.
2. **The cost is a rewrite for nothing he can feel.** Changing the grid means the map, ownership, border maths,
   pathfinding and every test built on them - 57 test files - and none of that reaches his hands.
3. **Hex is the better grid for fronts.** Six neighbours, no diagonal ambiguity: a front line is a line, not a
   staircase with corners that behave differently from their edges.

### The grid is not a decision for ever

In the owner's own terms, as relayed: the grid stays, and it is not settled for ever - if the movement tests turn up
a fundamental problem, the grid is reopened **by him, not by the implementer**, and when he sees the movement working
rather than at a date set in advance. No test is named here as the trigger, and none should be invented: the trigger
is his judgement when he sees the movement working.

## The game shell he described: project vision, not work for now

Main menu, accounts and guest play, profile, multiplayer lobby, game modes, map selection, settings,
leaderboards, friends, achievements, news, tutorial, match history, spectator, credits. Recorded here as the shape of
the finished project, in his order: engine first. None of it is scheduled, and none of it is a task yet.

## The frame for every task after this one

- **Freedom over the shape of the solution, never over the goal.** A better UI, a better way to draw the map, a
  better way to move troops are all welcome. Drifting into an RPG, a city builder or a slow strategy game is not.
- **His test of success:** a player who knows the two games knows how to play immediately, and then discovers the
  extra depth.
- **`demo/index.html` stays the primary run-and-test build for the whole of development.** A standing constraint,
  not a preference.

## What this document is not

It is not a plan, and it authorises no code. The arc is registered as tasks that sort after T-017b, in his order:
the movement, combat and expansion feel first; then the extra layers; drawing on the map last. The real-time work
is **a plan and a cost, and nothing else**, until Main has read the plan and the owner has seen what it costs. No
engine rewrite begins before that.

Palette and colour stay out of scope throughout, and nothing visual is built before the visual stage. The owner
has now given his direction for that stage, and it is recorded in the section below: his own words are the
decision, and only the stage itself is still open.

## The owner's visual direction, and the two layers it splits into

Recorded 7 December 2026. He resolved the apparent clash himself at 18:56 EET: the two descriptions are not in
competition, because they describe different layers of the same screen.

- **The world is muted.** The terrain, the nation colours and the borders on the map stay pale and muted, which is
  what `game-design.md` already carries (plains light green, snow pale white and blue, nation colours kept
  distinguishable). The earlier note that the map keeps pale colours is about this layer, and it stands.
- **The chrome is dark.** The interface around the map is near-black with dark gold: hex-edged buttons, one unified
  set of military icons, a resources bar, command buttons, an army-share selector.
- **No time buttons at all.** No turn counter, no end-turn control, and no play, pause or fast-forward control on the
  play screen. The game runs on its own, and the income on the resource bar reads per second rather than per turn.

When the visual stage comes, which stays the last stage, the player palette and the terrain palette are
**re-baselined together** to a muted set, with borders slightly darker than the fills they surround, and the
interface stays dark. One re-baseline, not two: a border can only be slightly darker than its fill if both are set
in the same change.

### What the map looks like: one continuous surface, and no visible grid

Recorded 7 December 2026, from his own message.

- **The territory reads as one continuous surface.** The hex grid is invisible to the player. Hex stays in the
  engine, for the maths; it disappears from the picture.
- **A border is not drawn per tile.** It is the outer edge of what a nation owns, following the shape of the land it
  holds, so an enclave shows as a spur and a separate holding shows as a pocket.
- **A contested front is a dashed line in a faint gold**, distinct from a national border.
- **Capture is visible in stages**: the attack path, then the fight on the tile while ownership stays legible, then
  the winner's colour spreading, then the flag or garrison at important sites only. No flag on every tile.
- **Terrain stays visible under the nation colour**, as a translucent layer, so a forest does not vanish when it is
  conquered.
- **Match start**: a capital with a few connected hexes and a balanced start for everyone, the rest neutral and
  contested. **His choice, over a full-nation start**: the expansion start.

### The terrain is a calm surface, not drawings

He asked whether the terrain should be detailed art or a simple calm surface, and the answer given was simple and calm
with a light texture, for three reasons he already owns. His own goal is that a player knows at a glance who owns what,
and detailed terrain competes with the nation colours for that glance. A tile is about ten pixels wide on his phone, so
detail becomes noise. And a full redraw is already 42.9 ms and 216,174 bytes at 393x852 before any texture is added.
Terrain stays legible as gradients and soft edges: water unmistakable, a darker ridge for mountains, a light green tilt
for forest. Not drawings.

### The consequence: a renderer rewrite, and it belongs to T-023

Merged per-nation outlines instead of a frame per tile means the drawing layer stops drawing hexes and starts drawing
boundaries. That is T-023's job, and it must be its own task with its own tests and its own rollback, not folded into
the visual stage as "the colours". Its plan states the cost in the counted terms used for the real-time arc.

What exists today, so that plan starts from a fact rather than an impression: `src/render/scene.mjs` gives every tile
a `stroke: tileStroke(tile)`, which is the visible grid, and `src/render/overlay.mjs`'s `boundaries()` emits one
segment per edge where ownership differs. No test pins the per-tile stroke (`git grep -c 'stroke' -- tests` matches
nothing), so removing the frame is not blocked by a criterion; but `tests/unit/overlay-borders.test.mjs` pins the
per-edge segment set in 3 tests, and the merged outline replaces exactly that.

### The growth front glides, and the settled edge stays the true edge

Recorded 7 December 2026, after he sent a 46-second recording of territorial.io on a phone. It is a requirement for
the drawing stage and not a change to the engine: the march rules, the clock and the ownership model stay exactly as
the real-time plan has them.

- **The growth front glides.** When ownership spreads across tiles, the drawn edge moves continuously instead of
  popping one hex at a time.
- **The settled border is still the exact merged hex edge.** A player must never see ground that is not his painted
  as his.
- **The smoothness is a soft gradient band that travels ahead of the settling edge and lands on it exactly**, so the
  animation is a rendering effect over true ownership and never a different truth.
- **It is per-frame animation**, so the drawing layer redraws only the moving band and the tiles it touches, never the
  whole screen: a full redraw is already 42.9 ms and 216,174 bytes at 393x852, measured, and a fluid front cannot
  afford that every frame.
- **The hard test that comes with it**: at every animation frame the set of tiles the picture claims as owned equals
  the engine's owner map, and when the animation ends the drawn edge is pixel-identical to the settled border. If a
  frame cannot pass that, the frame is wrong, not the test.
- **The band is derived from the same owner map the engine settles.** One source of truth, read by both the
  simulation and the drawing, so the animation cannot drift ahead of the truth it is drawing: there is no second
  copy of the ownership the band interpolates from, and no frame in which the picture knows something the engine
  does not.

This lands in the same drawing stage as the boundaries above, and it is T-023's work: its plan carries the band, the
per-frame ownership test and the cost, in the counted terms used for the real-time arc.

Two consequences for the record, neither of them acted on here:

- **The plan was amended to match this direction, at Main's ruling on 7 December 2026.** Revision 2 of
  `plan-2026-12-07-the-real-time-arc.md` had pause and a speed control in the page loop, and listed "pausing to think"
  as an exploit it closed. Revision 3 removes both, closes the pause exploit by construction, and keeps the fourteen
  re-baselined criteria and the measured numbers as they were.
- **Nothing visual is built now.** T-017 is the task in flight, and every task before the visual stage keeps drawing
  in the palette that exists.

### Three separate things, three different answers

Recorded 7 December 2026, correcting a claim the operator made to the owner and corrected the same day: that the
smoothness of the borders is a rendering job, so the cell count does not need to grow. That was true of the motion
and of the edge quality. It was not true of the shape, and the owner has understood it correctly.

The drawing stage carries three things that look like one, and they have three different answers:

- **Motion smoothness** is a rendering job at any cell count. The gliding growth front above is this, and it works
  on the lattice we have.
- **Border shape** is limited by the lattice. With 432 cells (24 by 18) the drawn border can be a smooth curve, but
  its shape is quantised to the hex lattice: the border follows hex edges, so its wobble is one cell wide. No
  high-resolution raster fixes that while every cell is painted whole.
- **World detail** - coastlines, islands, the small shapes that make a map read as a place - is limited by the
  lattice in the same way, and cannot be faked.

So the merged-outline work, the one continuous surface and no visible grid, delivers clean borders on a coarse
lattice. It does not deliver territorial.io's look, and this document is not to be read as promising that it does.

What that changes, and what it does not:

- The merged-outline rendering is needed at any cell count, so it still comes first.
- The decision on a finer grid waits until he has seen it on his phone. It is his decision, made on the picture.
- Nothing here starts a cell-count increase, re-scales the board, or lets a plan claim the coarse lattice is
  invisible.
- If a later task proposes more cells, it comes with a measured cost for the engine step and for the drawing, in
  the counted terms used for T-021, not with an estimate.

### The target he has now set: the fidelity of the land and the shape of the borders

Recorded 7 December 2026. The owner has decided the target, and it is not what this document said before it: a map
close to territorial.io in the fidelity of the land and the shape of the borders, not hexes hidden behind smooth
lines. Free and irregular national borders, not constrained to the hexagon; territory that grows and shrinks in
natural shapes following the direction of attack; coastlines, islands, rivers and small regions that are possible;
no hexes visible to the player. Hexes may stay in the engine if they suit the calculations, but they are not
necessarily the drawing units or the final ownership units.

That reframes the drawing stage rather than adding to it. Three things follow, and they are the plan:

1. **The merged-border stage is a visual test, not the accepted solution.** It is built, rendered and shown to him
   on his phone to establish how coarse 432 cells (24 by 18) reads. It is not written up as the fix, and no later
   task may treat it as settled.
2. **Then a measured comparison, which he asked for, of three cases**, on borders, detail and performance: 432 cells
   as today; a much finer hex grid, in the region of 4000 cells or more; and a finer ownership grid beneath the
   hexes, where the hex stays a grouping for economy, commands and the march while ownership lives on the finer
   grid. The numbers come from the engine step at each density, measured, not extrapolated: a linear estimate for
   ten times the cells is not a finding.
3. **The measurement that decides it is whether the step can be made dirty-cell.** If the engine step recomputes
   only the cells whose state changed, a denser grid may cost little more than the coarse one. That is measured
   before anyone concludes a finer grid is unaffordable, and it is measured first because it changes the answer.

What does not happen now: the board is not re-scaled, the finer grid is not started, and no plan claims a count. The
order is merged borders as a visual test, then the comparison with real numbers, then the owner chooses between a
finer hex grid and a finer grid under the hexes. That choice is his, put to him with the numbers in front of him.

### Known item for the drawing stage: in landscape the panels sit over the board

Measured on the round that closed the portrait void (T-017, 7 December 2026), at 844x390, where the map is drawn
at x 133.4..710.5 and y 8..382 - 577.1 by 374.0, 65.57% of the viewport:

| panel | its rect | hexes it touches | hexes entirely under it | hexes with their centre under it |
| --- | --- | --- | --- | --- |
| card | y 292..390, x 0..186 | 12 | 6 | 8 |
| action bar | y 356..390, x 275..570 | 27 | 0 | 12 |
| toast | y 308..331, x 675..844 | 4 | 0 | 2 |
| strip | y 0..30, full width | 48 | 0 | 24 |
| minimap, leaderboard, rail | - | 0 | 0 | 0 |

Of the board's 432 hexes, 91 touch a panel, 6 are entirely hidden (all six under the card) and 46 have their centre
under one. The earlier figures in this section, 90 touching and 17 hidden with 11 of them under the action bar, were
wrong: they came from a fit computed beside the screen rather than from the rect the screen draws, and from a
looser reading of "hidden". The numbers above are the reviewer's definitions, reproduce from the polygons the
screen actually draws, and are identical at the round's base commit and at its tip. That is the overlay model T-003 built - the map fills the device and the chrome floats on it - and T-017 did
not cause it: agents/muse/evidence/t017-landscape-unchanged.txt prints every landscape panel rect and the map's
drawn rect against the round's base commit and against its tip, identical to four decimal places.

It is recorded here because it costs the owner's own goal: the whole world at a glance is why the board is never
cropped, and a nation's home hex can sit under the action bar. Two candidate answers, neither chosen here and
neither built:

- **Fit the map to the free area rather than to the viewport.** The map would shrink to the rectangle the panels
  leave in landscape and grow back in portrait, which keeps every hex visible at the cost of a smaller board and a
  fit that changes with the chrome rather than with the screen.
- **Make the panels collapsible in landscape.** The chrome would fold to its labels on a tap and the board would be
  whole when it is folded, which keeps the map's size and makes the player ask for the board instead of seeing it.

The visual stage decides this with the rest of the chrome, because both answers change what the player sees first
and neither is a layout constant.

## Reference for look and feel, and what we do not take

Recorded 7 December 2026. The owner sent three pieces of reference material and asked for them to be filed: a systems
write-up comparing OpenFront.io and Territorial.io (AI-generated, summarising both fan wikis), and two screen
recordings of the two games played in a mobile browser. The operator examined all three. This section is **reference
for look and feel, not a system to copy**.

### What the recordings show

- **Territorial.io**, on an Africa map: its own map info panel reads "Overall Pixels: 771,168", with a land and water
  split. Its ownership grid is pixel-scale. The bottom bar carries the percentage send control, and the recording
  moves it through 30%, 20%, 9.4% and 0%. The leaderboard carries Balance, Population, Max Population, Interest, Income
  and Loss.
- **OpenFront.io**, in a mobile browser: a settings panel with HUD size, notifications size, graphics preset and a
  performance overlay; a radial action wheel on selection; a bottom resource bar; irregular national borders.
- **Neither game moves individual land units.** In both, an attack advances an ownership front. That is the
  load-bearing observation: our march is a differentiator, not an imitation of either game.

### The 771,168 number is the answer to the border question

771,168 ownership cells against our 432 is about 1,785 times as many. The organic border in territorial.io is the shape
of a pixel-scale grid, not a rendering trick. So the merged-outline work in T-017a cannot reproduce that shape on a
432-cell lattice, and this document must not claim it will. What T-017a establishes is how coarse 432 reads once the
per-cell outlines are gone.

### What we take now

1. The ratio send, already decided.
2. Organic borders, as the T-017a visual test and nothing more.
3. Annexation as an idea only, filed in `docs/design/ideas-2026-12-07-the-backlog.md`: surround an enemy region on all
   land sides, then take it without the usual troop cost. No task is created for it.

### What we do not take now

Gold economy, cities, factories, ports, trade ships, naval transport, nuclear weapons and SAM, alliances and
diplomacy. These are not additions to our game, they are a different game, and they are several times the current
scope. The owner's own priority order puts movement, combat and expansion first. No task from that write-up joins the
queue.

### Caveat on the write-up's numbers

Its balance numbers (80% of the land for a win, the terrain cost table, "since update 36") are an AI summary of fan
wikis. No rule is built on any of them without checking the source first.

## Reference: how the two games separate the world, the ownership and the picture

Recorded 7 December 2026 from the owner's own write-up: one WhatsApp message, wamid
`HBgMMjAxMTU0MTg5MTQyFQIAEhggQUMxRDVGNDIwRjJFMzBCNkI5NzU3MUYyMUQzOTVDMTAA`, sent 21:08 EET, 14,259 characters,
read in full from the message itself rather than from a summary. Filed at the operator's instruction (approvals A-054,
Main at 21:08). This section is **reference**: it records what the owner wrote, one correction that has to travel with
it, and the constraint his document does not name. The correction and the constraint are the operator's, not the
owner's, and the record keeps the two apart. It authorises no change of architecture. T-017a still comes first, and the
cell density is being tested separately before anything is decided.

### The split he describes

Neither game treats a pixel as a soldier, a cell or an object. Both separate three things:

1. **The simulation** - ownership, army, economy, combat, supply - which is the game's truth.
2. **The world map** - a high-resolution picture of the terrain and its detail.
3. **The renderer** - which draws, and does nothing else.

territorial.io keeps an ownership map as a picture and works on it at that resolution. OpenFront draws its map, units
and effects with a custom WebGL2 renderer, and keeps the detail of the map separate from the rules. Neither one moves
individual land units: both advance an ownership front (the observation A-049 already records).

### The three options he sets against each other

- **434 hex cells** - what we have. Coarse, cheap, and the lattice is visible at the size of a phone.
- **4,000+ land units** - a unit per piece of ground. Higher fidelity, a much higher simulation cost.
- **A hex engine with a finer visible ownership raster** - the hex grid keeps the rules, and the visible ownership is
  drawn at a resolution finer than the cell. He says this third one is worth trying first, with one condition of his
  own: if the state's border is really to be free, the visible ownership layer must allow ownership to change at a
  level finer than a hex, "otherwise we are back to the same problem".

### The correction that goes with it

**Option three is coherent only if the visible raster is derived from the hex grid.** The owner's document does not
say this; it is the operator's correction to it, and it is the condition the option needs to be an option at all. The moment that layer can change
ownership on its own it is no longer a picture of the simulation - it is a second simulation, and the two will
disagree, quietly, on the first frame where they do. The owner's condition is satisfied by deriving the raster from
the hex ownership with a sub-hex edge - the cell owns the ground, the raster draws where that ownership ends - and not
by giving the raster rules of its own. This is the same rule the loop already applies to the band: the drawing may
carry the motion, and it may never carry the truth (T-017a's D-002, D-003).

### The constraint his document does not name

**The renderer is SVG in the DOM today.** 432 cells as SVG polygons is fine - measured at 393x852 on the state the
page draws, one draw is 145,625 bytes and 8.005 / 11.601 / 23.810 ms over 25 draws
(`agents/muse/evidence/t017a-a4-baseline.mjs`). Four thousand cells as SVG paths will crawl on the owner's phone, and
a raster layer finer than a hex is more elements still. **A denser board needs canvas or WebGL first**, and that is
the real decision, not the cell count: the number of cells is a number, and the drawing technology is what decides
whether the number can be drawn at all. The density experiment being run now answers the visual question; this
paragraph is the reason a picture from it is not yet a plan.

### Follow-up: the drawing method before the count

Second message, wamid `HBgMMjAxMTU0MTg5MTQyFQIAEhggQUM3NzFBQzJFRkE3RTFCOEVCNDcxRUQxNjdCN0NDMzEA`, 21:11 EET the same
evening. It is an AI-drafted document the owner sent on - it contains a suggested reply for him to send and its
illustrations are AI search links - so this records what it asks for, not its prose.

- **He accepts the correction outright.** The drawing layer is derived from the engine's ownership, and the picture
  may not show an ownership the engine does not hold.
- **Solve the drawing method before raising the cell count.** SVG, Canvas 2D and WebGL compared on the same map, at
  today's 432 cells and at a larger count, measured on his Realme 10, and shown as shape - coasts, borders,
  expansion, occupation - not only as timings.
- **The line he wants kept, in his own words:** "the most important thing is that the team does not conflate 'faster
  drawing' with 'a more detailed world'; they are not the same problem." The same document says that switching SVG to
  WebGL will not by itself increase the detail of the land: it makes drawing faster, and so opens the way to testing a
  higher detail later.
- **His goal, stated plainly:** not drawing 432 cells faster, but knowing whether we can reach a border shape and
  detail close to territorial.io while the drawing and the simulation still agree.

Nothing is acted on from this. T-017a is still first, and the comparison runs as its own experiment with nothing
merged from it.
