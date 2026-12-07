# Technical decisions

Project-level decisions, and where this implementation departs from the owner's design
document. Per-task decisions live in `loop/tasks/<task>/decisions/`.

## Accepted from the design document

- Web, 2D, horizontal layout on phones, mouse + touch + keyboard (sections 1-2).
- Regions rather than big squares: many small adjacent regions with flexible borders (3).
- Six terrain types: mountains, forest, desert, plains, river, islands (3).
- Three kinds of control: military, political, economic (3).
- Server-authoritative multiplayer, replays, per-match ids (14). Not built yet; the core
  model is written so it can run inside a server tick later.
- The MVP in section 20 and the build order in section 21.

## Departures, and why

### D-001 - No build step, no dependencies, for now

The design document names React + PixiJS for the client (section 14). This repository starts
with plain ES modules and Node's built-in test runner instead.

Reason: the gate has to be one command that behaves identically for both agents on any
machine, and a dependency tree makes "the tests pass" depend on an install step that can fail
for reasons unrelated to the code. Every module in `src/core/` is pure logic that runs in Node
and in a browser unchanged.

Consequences: no JSX, no component library, and the renderer will need either Canvas 2D by
hand or a deliberate decision to add PixiJS when T-004 starts. Adding a dependency is a
decision for that task, not a default.

### D-002 - Hex grid, not squares

The design asks for small adjacent regions with flexible borders rather than big squares
(section 3). A hex grid gives six equidistant neighbours and a single integer distance
function, which keeps expansion cost and adjacency honest and cheap to test. The soft-border
look in the design is a rendering choice and does not constrain the underlying grid.

### D-003 - Determinism is a hard rule

Every generator takes a seed, every simulation step takes the tick number, nothing reads a
clock or `Math.random` inside `src/core/`. Reason: the gate must be able to run a scenario
twice and compare, and a replay engine (section 14) is impossible without it.

### D-004 - A match has no fixed time: it ends on the map or on a peace vote

**The owner's own rule, in his own terms, given in his message on 2026-12-07** (carried to this
repository by Main, who relays his messages; the content below is his, not a summary of it). It
**supersedes** the design document's figure - section 12.5's "longest quick-match duration: 25 minutes
targeted" and section 11's "15-25 minutes targeted" badge. He owns the design, so his word sets the rule
and the document's line is history rather than the target.

What he set out:

- **No fixed match time.** Nothing ends a match because a clock ran out.
- **A match ends when one player or team controls the whole map, or by a peace vote.**
- **A typical match is 8 to 10 minutes.**
- **A 1v1 can end in minutes, on a surrender** - the losing player concedes rather than being conquered
  tile by tile.
- **A balanced game can run 15 minutes or more.**

He named Territorial.io as the model.

What that means for the build:

- The win condition is map control, so the engine has to be able to answer "does one nation own every
  tile that has an owner" at any step, and a surrender or a peace vote is a command rather than a
  timer. Neither command is modelled yet: T-011's step engine owns the check, and the commands land with
  the screen that offers them.
- A step is 30 seconds of real time in this build - a design value stated in T-008's D-005, because the
  owner's rule gives match lengths and not step lengths - so a typical match is **16 to 20 steps**.
  Nothing in the simulation may assume a match ends at a fixed step, and no rule may be written against
  a step count.
- Balance is measured against that length, not against a clock: expansion, buildings and units have to
  matter inside the first handful of steps. T-009 and T-012 take their budgets from
  `loop/tasks/T-008-economy/decisions/D-005-the-match-length-and-what-it-implies.md`, which derives
  them from this decision.

### D-005 - No map editor: the development side makes the maps

**The owner's own decision, relayed by Main at 18:37 EET on 2026-12-07:** cancel the map editor entirely. The
development side makes the maps; the player only browses and selects one.

**Settled, 18:40 EET, and the document amended at 18:48 the same day.** Main relayed the owner's confirmation that
every decision is confirmed and this one is closed with them: the map editor is cancelled outright, the development
side makes the maps and the player only chooses. The contradiction recorded in the first version of this note is
resolved and this note is closed rather than left open.

The owner then asked for the old text not to be kept as history, so the design document was amended rather than
annotated. Its section 16, which specified the editor's tools and its sharing library, now states the rule in one
paragraph: the maps are made by the development side and the player chooses among them, with no tools in the game for
making or editing one. Its roadmap phase and its product table no longer list an editor either. Three mentions remain,
and they are the ones that describe OpenFront's own Scenario Editor inside the comparison of the two other games:
those are facts about those games, not plans for this one, and removing them would misstate what the comparison says.

### D-005 - The owner's four rulings of 2026-12-07 20:31, recorded as rules

**The owner's decisions, relayed by Main at 20:31 EET on 2026-12-07.** Each is written here with what it changes, so
the next agent reads the rule rather than the conversation it came from.

- **The send control belongs to T-017b, not to the real-time arc.** Both reference games put a send control on the
  main screen, no record designed ours, and T-017b's A5 had forbidden one arriving there - a criterion contradicting
  the owner's own direction. T-017b now owns it as A6: one control on the main screen, dispatching the exact-count
  `recruit` or `move` the engine already has. A5 is amended to name it, so the criterion no longer refuses the work.
- **The interface is Arabic and English, and the string table lands after T-017a and before the colour pass.** The
  requirement is in the owner's design document (`game-design.md:1054`, `:2031`) and was carried by no task; T-024 is
  registered for it. **From the commit that lands the table, no UI string ships without an entry in it** - that is the
  owner's rule, and T-024's A1 asserts it.
- **Siege and attrition are T-018's.** T-014's D-009 deferred them to a RUN-003 that was never registered: **RUN-003
  is void**, and the work is T-018's own, named in its task and its A5.
- **The HUD chips tell the truth.** `SHIPS` and `PLANES` draw numbers for forces the game cannot build while seven
  charged resources are never shown; T-017b's A7 fixes both on the page the owner judges, and naval and air stay in
  T-022.

**One caveat recorded with them.** The direction document's reference section (`direction-2026-12-07-the-feel-of-the-two-games.md:267`)
rests on our reading of the two recordings and the write-up, not on the originals, which are not tracked in this
repository: no `.mp4`, `.pdf` or `.bin` is in it. The owner has been asked whether he wants them committed. Until he
answers, that section is a record of what was seen, not a copy of what was sent.

### D-006 - The cell size is the look, until the simulation owns area smaller than a cell

**Ruling of the owner's deliberation, relayed by Main at 21:51 EET on 2026-12-07.** He asked the Architect and the
Reviewer to deliberate on one question - at 4,000+ land units, does raising the cell count produce organic borders, or
does the ownership representation itself have to change - and the Reviewer refused the Architect's answer. Both are
recorded here, the position and the refusal, so a later reader sees the argument and not only the winner.

- **The rule.** The cell size is the look, until the simulation owns area smaller than a cell. A border that is drawn
  finer than the ownership unit is either a second description of the border or fractional ownership under another
  name, and neither is free.
- **The route.** The count goes up, and the drawing method is what has to carry it: canvas with incremental rendering,
  judged on the owner's own device at the escalating counts. The density experiment's measurements are the evidence
  for the route (his Realme 10: canvas at 4,000 is 14.56 ms a frame and 46.9 fps; SVG at 4,000 is 10.7 fps), and the
  engine step inside that benchmark is a stand-in, so it says nothing about our engine's cost.
- **The Architect's diagnosis is kept.** Raising the count only shrinks the step of the staircase; it does not make
  the edge organic. That sentence stands.
- **The Architect's scalar field is refused, on two grounds.** If the step moves the scalar and the rules read it, it
  is fractional ownership under another name and carries the whole re-baseline list. If the rules do not read it, it
  is a second description of the border that the truth does not know about, and it is serialised state, which makes it
  worse than a drawing choice.
- **The geometry that settles it.** At 432 cells a cell is 15.7 px. A contour constrained to stay inside owned cells
  can only cut inward, at most half a cell - 7.8 px - and only on the convex side; it can never fill a notch. So it
  hides half the staircase and pays by painting up to 7.8 px of a nation's own ground as not its own at every corner
  (54 corners per nation on the demo), and a 45-degree border cannot come straight at 432 cells under that constraint
  at all. The midpoint curve fails harder and is refused under D-002's own rule, because it paints a nation's ground
  as not its: it breaks at a one-cell isthmus (the corridor vanishes), at a saddle (it draws a land bridge the engine
  did not give, changing connectivity), and at a one-cell enclave (it shrinks to a blob).
- **The held alternative, stated as held and not started.** Fractional ownership restricted to border cells, where the
  scalar is the truth and the rules read it. That is an engine change with its own re-baseline list and its own
  decision, and it is not started now.

### The three places income is computed (record note, 2026-12-07)

Income is computed in three places in `src/core/economy.mjs`, and only two of them read as homes:

1. `nationYield` (`:151`) - the nation's tiles plus its buildings. The base every other site starts from.
2. `nationIncome` (`:190`) - `nationYield` less upkeep. The number the nation card prints (`src/ui/snapshot.mjs:148`).
3. The affordable branch of `stepEconomy` (`:380`-`:404`) - it calls `nationYield` itself and subtracts upkeep inline,
   so the number the ledger actually moves by is computed a second time rather than taken from `nationIncome`.

The third is the unrecorded one: the same arithmetic as the second, written twice. T-015's O-7 raised it and T-020's A1
owns the fix - the affordable branch takes its income from `nationIncome`, with a test that bites if the two ever
diverge. Until that lands, a change to either home can move the settlement and the card apart with no test noticing.

**The owner's direction of 21:52 EET, added the same evening.** He is the decision-maker on this and it was sent after
A-055 was filed, so the ruling above is amended here rather than left to stand alone:

- **The order is measurement first.** The real engine step is measured before any decision about raising the cell
  count. 32k is not an approved final target and neither is any other count; the criterion is organic borders with a
  correct simulation and stable performance on his device, not a number in a table.
- **The cell-value question is answered in writing.** Whether a cell's value is a visual interpolation of the current
  ownership or real partial ownership that affects the simulation, and by what mechanism:
  `statement-2026-12-07-the-cell-value.md`. The answer is that it is a picture, and that the picture cannot pass the
  three cases he named - the one-cell corridor, the small pockets, the contact points - so it is not built.
- **The statement goes to the Reviewer for a ruling before any further talk of smoothing.**
- **During the measurement stage, nothing changes in the core engine or in `demo/index.html`.**

**Correction to the geometry bullet above, 2026-12-07 22:10 EET, from the Reviewer's ruling on the statement.** The
bullet says "54 corners per nation on the demo": 54 is the number of border **edges** per nation, not of corners, and
no script produced it. Measured on the state the page draws (`node agents/muse/evidence/t017a-border-corners.mjs`):
two nations of 40 cells, 54 border edges each, **24 and 23 convex corners** - the only places an inward cut can act -
and **21 and 20 notches**, where it can never act at all. Cutting every convex corner as far as a contour confined to
owned ground may go would paint 1.00 and 0.96 cells of a nation's own forty as somebody else's (2.5% and 2.4%).
Its output is committed beside it (`agents/muse/evidence/t017a-border-corners.out.txt`), because a figure a
decision rests on has to be one a reader can reproduce. The
bullet's "at a saddle (it draws a land bridge the engine did not give)" also names the wrong mechanism for an inward
cut: **an inward cut separates, it does not join.** What joins two holdings is a smoothing that fills notches, and the
case for it is the one-cell gap, now the third of the three cases drawn in
`statement-2026-12-07-the-cell-value.md`. The rest of the bullet stands: the half-cell bound, the impossibility of a
45-degree edge at 432 cells under that constraint, and the refusal.
