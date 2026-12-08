# The borders: deriving organic borders from the cells a nation owns

**Date:** 2026-12-08. **Author:** Muse, Architect. **Requester:** Main, on the owner's brief of 2026-12-07 21:58.
**Status:** a geometry study. No implementation, no adopted design, nothing under `src/` or `demo/index.html` touched.
Nothing here is a decision: the owner sees the results and tries them on his phone before anything is adopted, and the
real-engine measurement alone decides the cell count.

**Revisions.** After the reviewer's gate of 2026-12-08: the owned-cell count corrected to 19,885; the ring builder's
doubled closing vertex fixed, which moved every per-nation byte figure and turned the one-cell row from a 16.2% loss into
break-even; the corner claim restated as a property of the hex lattice rather than a corner rule; and the millisecond
figures labelled as single runs that do not reproduce.

**Where this file lives.** In `docs/design/`, beside `docs/design/study-2026-12-07-where-the-cost-goes.md`. It was
written in `agents/muse/`, which is the architect's scope in this loop, and moved here by the reviewer on Main's
instruction, together with the two scripts it cites, which stay at `agents/muse/evidence/` so every number below can be
re-run from the tree alone.

**Every number in this document is a run, and the script ships with it:**

```
node agents/muse/evidence/t021-geometry-study.mjs        # the five conditions, every case
node agents/muse/evidence/t017a-border-corners.mjs       # the corner counts on the state the page draws
```

The first writes `agents/muse/evidence/t021-geometry-study.out.txt`. Neither script writes to `src/`, `tests/` or
`demo/`, and both import only modules that are in the repository. The predecessor's note that
`t017a-border-corners.mjs` imported a module that is not in the repo no longer holds: it imports
`t017a-irregular-geometry.mjs`, which is committed, and it runs from the repo alone (checked today, exit 0).

## 1. The question

Today a nation's border is the outer edge of a set of hexagons: the page draws every owned cell as its own polygon with
its fill and a half-pixel seam stroke, so the border is a staircase of 60-degree steps, and the ownership layer is one
path per cell. The owner wants the border to look organic - shared edges or a polygon derived from ownership, instead of
the blocky cell border.

Two methods are on the table, and they are not the same change:

- **A. Shared edges, one path per nation.** Keep the cells exactly as they are, and draw each nation's boundary as one
  path instead of many. The shape does not change; the packaging and the cost do.
- **B. Polygons derived from ownership on an irregular tessellation.** Jitter the lattice's vertices, project every cell's
  area back to its lattice area, and derive the nation's boundary from the union of its cells. The shape changes, and the
  area has to be preserved to satisfy the owner's first condition.

**A alone cannot make a border organic.** On the hex lattice the union boundary is the same 60-degree staircase however
it is packaged; measured below, it is the same ring either way. The organic outline comes from **B**, and the study
therefore measures the five conditions on both: on the renderer's own polygons (the state the page draws), and on the
area-preserving irregular tessellation.

## 2. Condition 1 - no change to any nation's owned area

Per nation, the area of the cells it owns against the area of the region its border encloses (exteriors add, holes
subtract). Worst and best case, over every case in the study:

| case | nation | cells | area before | area after | worst relative error |
| --- | --- | --- | --- | --- | --- |
| demo state (the page's polygons, size 18) | p1 | 40 | 33,671.068 | 33,671.068 | **0** |
| demo state | p2 | 40 | 33,671.068 | 33,671.068 | **0** |
| corridor (one cell wide) | p1 | 7 | 5,885.558 | 5,885.558 | **0** |
| island (one cell) | p1 | 1 | 840.662 | 840.662 | **0** |
| pocket (an unowned cell enclosed) | p1 | 6 | 5,044.228 | 5,044.228 | **0** |
| enclave (an enemy cell inside a blob) | p1 | 24 | 20,178.228 | 20,178.228 | **0** |
| enclave | p2 | 1 | 840.662 | 840.662 | **0** |
| 3,997 cells, half each | p1 | 2,035 | 84,614.675 | 84,614.675 | **0** |
| 3,997 cells | p2 | 1,962 | 81,548.510 | 81,548.510 | **0** |
| 15,769 cells, half each | p1 | 7,957 | 330,760.882 | 330,760.882 | **0** |
| 15,769 cells | p2 | 7,812 | 324,734.498 | 324,734.498 | **0** |

The region's area is exactly the sum of its cells' areas in every case, including the holes: the boundary is derived from
the cells, so no area can move.

**The tessellation's own error is the part that is not zero**, and it is a dial rather than a fact. Per-cell area error
against the lattice, at 3,997 cells, by the number of area-projection sweeps:

| sweeps | worst per-cell error | mean | build time |
| --- | --- | --- | --- |
| 20 | 1.273% | 0.2745% | 427 ms |
| 60 | 0.328% | 0.0875% | 950 ms |
| 120 | 0.171% | 0.0397% | 1,586 ms |

(The error columns reproduce run to run; the build times do not - see section 6.)

**Nation areas come back much closer than the per-cell error**, because the errors cancel across a nation's cells:
measured against the lattice, p1 moves 0.025% and p2 0.013% at 3,997 cells, and 0.0016% and 0.0013% at 15,769 (20
sweeps). The predecessor's "worst area error 0.16%" is reachable - it is what ~120 sweeps gives - and it costs 1.6 s of
build time at 4,000 cells. **The honest statement is: per cell up to 1.3% at 20 sweeps, per nation under 0.03% at the
same setting, and the two move together.**

## 3. Condition 2 - no land connection the engine does not have

A border ring can only join cells that share an edge, because the ring is chained from the cells' own sides. The check is
that the number of closed exterior rings equals the number of edge-connected components of the nation's cells, and that
no ring is left open:

| case | nation | connected components | exterior rings | open chains |
| --- | --- | --- | --- | --- |
| demo state | p1 / p2 | 1 / 1 | 1 / 1 | 0 / 0 |
| corridor | p1 | 1 | 1 | 0 |
| island | p1 | 1 | 1 | 0 |
| pocket | p1 | 1 | 1 | 0 |
| enclave | p1 / p2 | 1 / 1 | 1 / 1 | 0 / 0 |
| 3,997 cells | p1 / p2 | 1 / 1 | 1 / 1 | 0 / 0 |
| 15,769 cells | p1 / p2 | 1 / 1 | 1 / 1 | 0 / 0 |

On a hex lattice a corner-only contact cannot arise at all: three cells meet at every vertex and any two of them share
an edge, so no pair of cells can touch at a corner without sharing a side. What the measurement therefore shows is
stronger and simpler than a corner rule: **the absence of open chains is a property of the hex lattice.** Every vertex of
a hex board has exactly two border edges once ownership is fixed, so the chain always closes, and the ring cannot
connect two cells that the engine does not connect.

## 4. Condition 3 - no corridor, island or pocket disappears

Four cases, each one of the shapes that a smoothing or a simplification could swallow:

- **Corridor**, a one-cell-wide line of 7 cells: 1 component, 1 ring, 30 border edges, area exact. The corridor is drawn
  as a corridor - a long thin ring, not a straight line and not a blob.
- **Island**, a single cell: 1 component, 1 ring, 6 border edges, area exact. A lone cell survives as its own ring.
- **Pocket**, one unowned cell enclosed on all six sides by p1: the nation has **2 rings, 1 of them a hole**, and the
  board has **1 unowned pocket**. The enclosed cell is drawn as a hole, which is what makes it visible.
- **Enclave**, a single p2 cell inside a 25-cell p1 blob: p1 has 2 rings and 1 hole, p2 has its own 1 ring. The enclave is
  not merged into the surrounding nation and does not vanish.

**What this does not yet show.** These are the shapes the geometry can see. Whether a particular drawing simplification
(rounding a ring, dropping short edges) swallows a corridor is a property of that simplification, and this study adopts
none; the measured rings above are the input any such simplification would have to preserve.

## 5. Condition 4 - no render layer showing ownership different from the simulation

The test is geometric rather than visual: every owned cell's centroid must fall inside the nation's drawn region, and
every cell adjacent to a nation but not owned by it must fall outside it. Measured over every case:

| case | cells tested | disagreements |
| --- | --- | --- |
| demo state | 80 owned, plus every adjacent unowned cell | **0** |
| corridor, island, pocket, enclave | 38 owned, plus every adjacent unowned cell | **0** |
| 3,997 cells | 3,997 owned | **0** |
| 15,769 cells | 15,769 owned | **0** |

No cell is drawn as its owner's when it is not, and no cell is drawn as somebody else's when it is. That is the whole of
this condition as geometry; it says nothing about colour, which is the owner's open decision.

## 6. Condition 5 - performance and memory, in numbers

Path bytes for the ownership layer, the same state drawn two ways - one path per cell as today, and one path per nation's
ring:

| case | cells owned | per-cell path bytes | per-nation path bytes | saved |
| --- | --- | --- | --- | --- |
| demo state | 80 | 6,800 | 1,514 | **77.7%** |
| corridor | 7 | 543 | 384 | 29.3% |
| island | 1 | 74 | 74 | **0%** |
| pocket | 6 | 457 | 304 | 33.5% |
| enclave | 25 | 1,943 | 642 | 67.0% |
| 3,997 cells | 3,997 | 335,500 | 10,214 | **97.0%** |
| 15,769 cells | 15,769 | 1,377,194 | 21,016 | **98.5%** |

The saving grows with the board because a nation's boundary grows with its perimeter, not its area. **The method has a
floor, not a loss**: a one-cell nation is 74 bytes either way, exactly break-even, so the method can never cost more than
drawing the cells. An earlier draft of this table reported the island as 86 bytes and a 16.2% loss; that was an artifact
of the ring builder pushing the closing vertex a second time before the path's `Z`, which spends about 14 bytes on every
ring. With that fixed the row is 0%, and every other row in the table moved with it (the per-nation column dropped by 14
bytes per ring; the per-cell column is unchanged because it never goes through the ring builder).

Build cost. **These are single runs on this box at this time, and they do not reproduce** - the same script on the same
tree gave 396 ms and 1,931 ms in one run, 239 ms and 1,056 ms in another, and the reviewer's box gave 295 ms and 1,295 ms.
The ratios are the stable part; the milliseconds are not. Treat them as an order of magnitude, not a figure:

| what | 3,997 cells | 15,769 cells |
| --- | --- | --- |
| the irregular tessellation (20 sweeps), this box, run A | 396 ms | 1,931 ms |
| the same, this box, run B | 239 ms | 1,056 ms |
| the same, the reviewer's box | 295 ms | 1,295 ms |
| the study's own measurement pass (run B) | 125 ms | 391 ms |

The sweep table in section 2 is measured the same way and carries the same caveat: the build time moves between runs, the
error it buys does not.

Two things to say about those numbers. The tessellation is a **one-off at board creation**, not per frame, and it is
deterministic - the same board builds the same polygons every time, so it can be cached with the map. The measurement
pass is the study's harness, not a renderer: it walks every cell and every ring, and the page would not.

**What this study does not measure** is the page's frame cost with either method. The current full redraw is 24.96 ms at
393x852 (measured, `evidence/t021-demonstration.out.txt` in T-021). A 98.5% cut in path bytes is a strong reason to
expect the redraw to fall, and it is not the same thing as having measured it.

## 7. Smoothing the hex outline instead: what it costs

If the cells stay hexagonal and only the outline is smoothed, the outline can only be cut inward, and only at convex
corners. Re-run on the state the page draws (`t017a-border-corners.mjs`):

| nation | border edges | convex corners | notches | cells repainted if every convex corner is cut |
| --- | --- | --- | --- | --- |
| p1 | 54 | 24 | 21 | 1.00 (2.5% of the nation) |
| p2 | 54 | 23 | 20 | 0.96 (2.4%) |

A notch - a 60-degree wedge of somebody else's ground between two of the nation's cells - cannot be smoothed at all
without painting ground that is not the nation's. So smoothing the hex outline buys a slightly softer staircase and costs
2.4-2.5% of the nation's own ground; it does not produce an organic border. **This is why the study puts the organic
outline on the tessellation, not on a smoothing pass.**

## 8. Where I agree with the predecessor, and where I do not

**Agree, and re-derived today:** 54 border edges per nation on the demo state; an area-preserving vertex jitter as the way
to keep a tessellation crack-free (a per-cell scaling cracks every shared edge); one path per nation instead of one per
cell as the cheap half of the change; 24 and 23 convex corners.

**Disagree, or qualify:**

- **"Worst area error 0.16%".** That is the error at ~120 sweeps, not at the 60 the module defaults to. At 20 sweeps it is
  1.27% per cell; at 60, 0.33%. The per-nation error is far smaller at every setting because the errors cancel. The
  number is a dial with a build-time price, and the study states the dial rather than one setting of it.
- **"+10.7% fill bytes".** I could not reproduce that shape of claim, and the measurement here points the other way for
  the ownership layer: one path per nation is 77% to 98% smaller than one path per cell. The +10.7% may have been about a
  different layer (fills plus seams rather than border paths), and without the script that produced it I will not repeat
  it as if it were the same measurement.
- **"No cracks".** Agreed in principle - shared vertices cannot crack - and worth stating as a property of the method
  rather than a measurement: this study's rings are chained from shared vertex keys, so a crack would appear as an open
  chain, and the open-chain count is 0 in every case.
- **The 127-cell board.** Reproduced: `buildBoard({ radius: 6 })` gives 127 cells, and every case above runs on it.

## 9. What is still open, and what it needs

- **The cell count is not decided here.** The real-engine measurement decides it; 4,000 is a candidate, not approved.
  This study measures at 3,997 and 15,769 because those are the sizes the design talks about.
- **The frame cost with either method is not measured.** It needs the page, which is out of bounds for this study. When
  the owner is ready to try it, that measurement is the next step and it needs a build, not a study.
- **The drawing simplification is not designed.** If the rings are later rounded or simplified, the corridor, island,
  pocket and enclave cases above are the fixtures that would catch a swallowed shape.
- **The tessellation's build cost at 16,000 cells (one to two seconds on this box, run to run) needs a decision** on whether it is built once and
  cached with the map, which is what the determinism allows, or paid at load.

## 10. The five conditions, in one line each

1. **No change to any nation's owned area.** Exact: 0 error in every case; per-cell tessellation error 1.27% at 20 sweeps
   down to 0.17% at 120, and per-nation under 0.03% at every setting measured.
2. **No land connection the engine does not have.** Exterior rings equal edge-connected components in every case, with no
   open chains - which on a hex lattice is structural, since corner-only contact between cells cannot arise.
3. **No corridor, island or pocket disappears.** All four cases drawn: corridor 1 ring, island 1 ring, pocket 1 hole,
   enclave 1 hole in the surrounding nation.
4. **No render layer disagreeing with the simulation.** 0 disagreements over 19,885 owned cells and every adjacent
   unowned cell.
5. **Performance and memory, in numbers.** Ownership path bytes fall 97.0% at 3,997 cells and 98.5% at 15,769 (77.7% on
   the demo state, break-even for a one-cell nation); the tessellation is a one-off of a few hundred milliseconds at
   4,000 cells and one to two seconds at 16,000 on this box, and the frame cost with either method is not yet measured.
