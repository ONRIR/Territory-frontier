# Is the cell value a picture of the ownership, or an ownership of its own?

Written by the Architect at Main's request on 2026-12-07 21:52 EET, from the owner's direction, for the Reviewer to
rule on before any further talk of smoothing. It answers one question, in his words: is the value of a cell a visual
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

1. **The one-cell corridor** (`corridor`). A corridor one cell wide between two territories of one nation, with the
   other nation on both sides. At 432 cells a cell is 15.7 px, so the corridor is 15.7 px wide. A contour that may cut
   inward half a cell from each side - 7.8 px and 7.8 px - leaves **nothing**: the corridor vanishes from the picture
   while the engine says the ground is connected. A picture that deletes a connection the engine has is worse than a
   staircase.
2. **The small pocket** (`pocket`). One cell of one nation inside the other. It has half a cell to give on every side,
   so a smoothed contour shrinks it to a dot or loses it, while the engine says the cell is owned and its owner's
   population and income count it.
3. **The contact point** (`contact`). Two holdings of one nation that meet at a single vertex. The drawing today keeps
   them apart: two separate closed rings, visible as two separate red hexagons in the 4x render. A contour through the
   shared edge midpoints would run round both and join them into one shape, drawing a land bridge the engine never
   gave and changing connectivity on the screen.

The first two fail the rule against painting owned ground as unowned; the third fails the rule against claiming ground
that is not owned. Together they are the whole argument: a picture that is derived from the ownership cannot be
smoother than the ownership without claiming something the engine does not say.

## What the drawing is today, and what it is not

The drawn edge is the boundary of the owned set, exactly. Each nation's path is the closed rings of its own territory
(D-007), no point of it lies outside a cell the engine owns, and no cell the engine owns is painted as another
nation's. The corridor stays a corridor, the pocket stays a cell, and two holdings that meet at a vertex stay two
rings - the renders above are the evidence for all three.

The smallest feature the drawing can show is therefore one cell, and at the demo's camera on a 393x852 page that is
15.7 px. **The cell size is the look.**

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
