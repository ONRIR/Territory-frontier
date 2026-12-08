# T-025, the completion report, in the four parts A11 asks for

Written in round 5 to answer O-7. It replaces the two documents that stood as this round's report: the A6 and A9 sections of
`evidence/submit-message-draft.md`, and the 06:03 EET message to Main. Both stay where they are as the record of what was said at
the time; neither is the report.

The four headings are A11's own words, in its own order. Each says what it holds and what it does not.

## Rule correctness and determinism

**What it says.** The gate on the candidate tree is `node --test tests/**/*.test.mjs`, and it passes 340 of 340 on
`b1d6fe6` (`loop/tasks/T-025-the-resource-bar/gate/gate-r4-architect.log`, header `tree: b1d6fe6 on agent/architect`; round 5's
own log is the same command on the same tree plus this round's record files). The same 340 pass on `main` at the landed tree
`33dfcf9`, which the reviewer ran a second time independently.

Determinism is asserted, not argued. `tests/unit/resource-bar.test.mjs` draws the same state at the same viewport twice and
compares the two drawings byte for byte, so a row that read a clock, a random number or a map iteration order fails there.
`tests/unit/hud-layout.test.mjs` asserts the strip carries the turn number and exactly two next-turn controls, each hit inside
the strip, so the counter A12 names cannot be lost without a test failing.

A6's mutation record is `evidence/a6-the-bar-follows-the-engine.out.txt`. One kept mutation inside the engine function a row
reads, `stocksOf` no longer reading the treasury, makes A5 and A10 fail; the other candidates are listed there with their
diffs, and every mutation was reverted with `git checkout` before the commit that carries the file. The record is the failing
run, not a passing one.

**What it does not say.** Nothing here proves the engine's arithmetic sound. The UI calls `stocksOf`, `nationIncome`,
`nationYield` and `RESOURCE_TABLE` and draws what they return; if the engine's income is wrong, the bar is wrong in exactly the
same way and these tests stay green. That is the boundary the A3 note draws, and it is the honest one for a task whose scope
excludes `src/core`.

## Feature completeness

**What it says.** A1 to A8 are asserted in `tests/unit/resource-bar.test.mjs` and `tests/unit/hud-layout.test.mjs`: nine rows
whose ids are exactly `RESOURCES` in its order, labels from one table, glyph on the row, values and deltas from the engine's own
functions, a delta exactly where the entry is not a stock, the army row's count per unit type and the army's own gold, and the
panel shares. The rail rule from A-107 is asserted in `tests/unit/hud-draw.test.mjs`: no drawn text anywhere is under six pixels
wide at 844x390, 393x852 and 360x800, single digits exempted.

A9's renders were drawn in headless Chrome from the built page at exactly 844x390 and 393x852 and looked at, then the strip and
the rail cropped and enlarged with point filtering and looked at again. The files are in this directory and are the output of
`a9-renders.sh` beside them, which builds the page and redraws all six, so they can be regenerated rather than trusted:
`shot-844x390.png` and `shot-393x852.png` (the page at scale 2, with the palette line under it), `strip-844x390.png` and
`strip-393x852.png` (the strip at 1.5x), `rail-844x390.png` and `rail-393x852.png` (the rail at 4x). The card and its army row
are in the two full shots rather than in a crop: the portrait arrangement places the card where `panels.card` does not name it,
and a crop cut from a box the drawing does not use would be a picture of the wrong thing.

**The renders are drawn in the provisional palette.** Colour is the owner's decision and comes last, at the visual stage, so
nothing in them should be read as a colour that has been decided. That sentence is the label A12 asks for, and it is repeated in
the message that carries the renders.

**What it does not say.** Ships and aircraft as stocks are not here; their systems do not exist in the engine and T-022 owns
them. The bar's final visual design and where it sits in the portrait layout are the visual stage's, not this task's.

## Performance under load

**What it says.** Measured, in the form `agents/muse/evidence/t017a-a4-baseline.mjs` already uses, by a script in the same
place: `node agents/muse/evidence/t025-the-bar-under-load.mjs`, output at `evidence/a11-the-bar-under-load.out.txt`. Two states,
because "under load" has to mean something: the demo the page opens on, and a loaded one of four nations on a 32x24 board
holding sixty tiles each. One draw is `demoScreen({ state, viewport })`, the same call the page makes.

| state | viewport | full draw, median | min to max | SVG bytes | polygons | paths | resource text nodes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| demo, 2 nations on 24x18 | 844x390 | 9.702 ms | 4.713 to 22.882 | 175,416 | 432 | 53 | 26 |
| demo, 2 nations on 24x18 | 393x852 | 7.855 ms | 4.683 to 19.945 | 175,204 | 432 | 48 | 26 |
| loaded, 4 nations on 32x24 | 844x390 | 11.411 ms | 8.657 to 32.892 | 296,425 | 768 | 89 | 26 |
| loaded, 4 nations on 32x24 | 393x852 | 11.128 ms | 8.607 to 29.406 | 295,341 | 768 | 89 | 26 |

A frame is measured through the page's own `mountScreen` against a stub document: one step, one frame, and what the frame wrote.
At both viewports and both states it rewrites one element, the band path, with three attributes, 76 to 87 bytes against a full
redraw of 175 to 296 kilobytes. The ratio runs 0.000251 to 0.000497, so a step's frame is between two and four hundredths of a
percent of a full draw. The drawing is byte-identical after the frame, which is the property that says a step moves the band and
not the page.

Machine: AMD EPYC 9655, one core visible to the process, linux 7.3.4, node in this container. 25 timed draws after 5 warm ones,
median reported with the range beside it, because two runs of the same code on this box have been a few milliseconds apart.

**What it does not say.** No device frame rate, no memory, no long-run profile, and no target. These are node draws on one
machine, and the numbers say what the drawing costs, not what the page feels like on a phone. The owner tests every build on his
own phone, and that is the measurement that decides.

## Record correctness

**What it says.** Every number in this report is the output of a command in this repository, and each names the file it came
from: the gate logs under `gate/`, the mutation record under `evidence/`, the draw measurements under `evidence/`, and the
renders by filename in this same directory, redrawable with the script beside them. The palette is labelled provisional in this report and in the message that carries the renders. The open
rail deviation is recorded as open, with the numbers, rather than closed by widening the mockup's own 0.042 share.

**What it does not say.** No record here claims the engine is sound, no record claims the colours are decided, and no record
claims a target for the draw. The rail label width deviation stays open for the owner, because closing it needs either a rail
wider than the mockup or type under the eight-pixel floor, and both are his call.
