# Is the cell value a picture of the ownership, or an ownership of its own?

Written by the Architect at Main's request on 2026-12-07 21:52 EET, from the owner's direction, for the Reviewer to
rule on before any further talk of smoothing. **Revised at 22:10 EET on the Reviewer's ruling on this statement: the
third case is replaced because the geometry says it cannot exist, the corridor fixture is rebuilt because it had no
connection to lose, the numbers are measured by a script instead of asserted, and the last section says plainly what
the pictures are and are not evidence for.** It answers one question, in his words: is the value of a cell a visual
interpolation of the current ownership, or real partial ownership that affects the simulation? **It is the first, and
the first cannot be made to work - which is why nothing of it is built.**

## The answer, and the mechanism that decides it

One question decides which of the two a per-cell value is: **do the rules read it?**

- If they do, it is fractional ownership under another name: the unit of simulation is no longer the cell, and
  expansion, supply, combat and the ledger all have to be re-derived against it, with their own re-baseline list.
- If they do not, it is a picture of the ownership - a second description of the border, computed at draw time, that
  the truth does not know about. That was my proposal: a scalar per cell, moved by the step, drawn as the level set of
  the field. It is a picture. It is not state, and it is not an ownership.

A picture has one rule it cannot break, or it becomes a lie: **it may not paint ground the engine does not own, and it
may not paint a nation's own ground as somebody else's.** Both halves are needed. The reviewer's geometry is what
kills it: a contour confined to owned cells can only cut **inward**, at most half a cell, and only on the convex side,
so it can hide half a staircase but it can never fill a notch - and every corner it smooths is paid for by painting
the nation's own ground as not its own.

## The three cases the owner named, drawn by the renderer we have

`node agents/muse/evidence/t017a-smoothing-cases.mjs` builds one small board per case, draws it through the page's own
modules, and screenshots it at 393x852 and again with the camera four times closer. The pictures are committed beside
the script: `t017a-case-<case>-normal.png` and `t017a-case-<case>-4x.png`.

The owner named the corridor, the pockets, and contact points. **The third does not exist on a hexagonal grid**: three
cells meet at every vertex and any two of them share an edge, so two cells cannot touch at a vertex without also
touching along an edge. The first fixture that claimed it built two cells a whole edge apart and drew a cell of the
other nation between them - which is the gap below, under another name. It is replaced, not renamed.

1. **The one-cell corridor** (`corridor`). A corridor one cell wide joining a blob of one nation at each end, with the
   other nation on both sides of it. At 432 cells a cell is 15.7 px, so the corridor is 15.7 px wide. A contour that
   may cut inward half a cell from each side - 7.8 px and 7.8 px - leaves **nothing**: the two blobs appear separated
   while the engine says the ground is connected. A picture that deletes a connection the engine has is worse than a
   staircase. (The first fixture of this case had no land at the ends, so it could not show a connection being lost at
   all; the blobs are now built, and the normal render shows them joined by the single row.)
2. **The small pocket** (`pocket`). One cell of one nation inside the other. It has half a cell to give on every side,
   so a smoothed contour shrinks it to a dot or loses it, while the engine says the cell is owned and its owner's
   population and income count it.
3. **The one-cell gap** (`gap`). Two parts of one nation separated by a single cell of the other. The drawing today
   keeps them apart, because they are apart. A smoothing that closes narrow notches - the other half of what makes an
   outline look organic, and the half an inward cut cannot do - fills that one cell and joins the two parts into one
   shape: a land connection on the screen that the engine never gave.

**The two mechanisms fail in opposite directions, and the rule forbids both.** An inward cut only ever deletes: it
loses the corridor and the pocket, and it pays with the nation's own ground at every convex corner. A cut that fills
only ever adds: it closes the gap into a bridge and paints ground the engine does not own. A picture derived from the
ownership cannot be smoother than the ownership in either direction without claiming something the engine does not say.

## What the geometry costs, in numbers a script produces

`node agents/muse/evidence/t017a-border-corners.mjs`, on the state the page draws - two nations of 40 cells each:

| | p1 | p2 |
| --- | --- | --- |
| cells | 40 | 40 |
| border edges (the length of the outline) | 54 | 54 |
| convex corners - where an inward cut can act | 24 | 23 |
| notches - where it can never act | 21 | 20 |
| ground painted as not its own if it cut every convex corner as far as it may | 1.00 cell (2.5%) | 0.96 cell (2.4%) |

D-006 carried "54 corners per nation on the demo". 54 is the number of border **edges**, not of corners, and no script
produced it; it is corrected there and here. The corners an inward cut can act on are 24 and 23, the places it cannot
reach at all are 21 and 20, and cutting every reachable corner as far as a contour confined to owned ground may go
would paint 1.00 and 0.96 cells of a nation's own forty as somebody else's. The script's own output is committed
beside it - `agents/muse/evidence/t017a-border-corners.out.txt`, the run this table is read from - so the numbers
can be reproduced without trusting this page. The outline stays a staircase because 21
of its turns are notches, and the 24 it could cut are the ones it would have to lie about.

## What the drawing is today, and what it is not

The drawn edge is the boundary of the owned set, exactly. Each nation's path is the closed rings of its own territory
(D-007), no point of it lies outside a cell the engine owns, and no cell the engine owns is painted as another
nation's. The corridor stays a corridor, the pocket stays a cell, and the two parts across a one-cell gap stay two
parts.

The smallest feature the drawing can show is therefore one cell, and at the demo's camera on a 393x852 page that is
15.7 px. **The cell size is the look.**

## What the pictures are, and what the refusal rests on

The six renders are the baseline and nothing more. Each draws the exact boundary of the owned set through the renderer
we have, so they show the corridor, the pocket and the gap as the engine holds them - the features a smoothed contour
would break. **Not one of them contains a smoothed contour, so not one of them shows the failure.** The refusal is
geometry: a contour confined to owned cells can only cut inward, and an inward cut deletes the corridor and shrinks
the pocket while paying with the nation's own ground at every convex corner; a contour that fills notches paints
ground the engine does not own and closes the one-cell gap into a land bridge. The pictures are where the features are
looked at, not the proof of the refusal.

## The alternative that is not a picture

Fractional ownership of border cells, where the scalar **is** the truth and the rules read it. That is an engine
change with its own re-baseline list and its own decision. It is held, and it is not started (D-006).

## What this asks of the loop now

- The order is measurement first: the real engine step measured before any decision about raising the cell count. 32k
  is not an approved target, and no count is.
- The criterion is organic borders with a correct simulation and stable performance on the owner's device, not a
  number in a table.
- During the measurement stage nothing changes in the core engine or in `demo/index.html`.
- Nothing in this statement is implemented. The Reviewer's ruling on it comes before any further talk of smoothing.
