# O-9 - The seven render files the report names are not in the tree

Status: RESOLVED
Closed: fixed in `8894548`, verified by the reviewer at round 6 by running the render script.
Raised by: reviewer
Round: 5
Target: code
Severity: major

Reason: The completion report's Feature completeness section names seven files as the A9 evidence - `shot2-844x390.png`,
`shot2-393x852.png`, `shot3-393x852.png`, `strip-844.png`, `strip-393.png`, `rail-portrait-after.png`,
`chip-uranium-after.png` - and its Record correctness section says "every number in this report is the output of a command in
this repository, and each names the file it came from ... and the renders by filename". None of the seven is in the tree, at
the candidate or at any commit, so that sentence is false for them and a reader who wants to see what was looked at finds
nothing. The plan asks for the renders as files, not only as a description: `plan.md:114`, "The renders as files plus a
written inspection of what was looked at, at both sizes". The repo already keeps renders this way - `agents/muse/evidence/`
holds nine `t017a-*.png` - so the convention is not in question, and a previous reviewer rejected a round for exactly this:
`9be1eeb review(T-017a): R-1 REJECT ... and the renders are not in the tree`, fixed at `b853a56 ... the renders in the tree`.

Evidence: `git ls-tree -r --name-only HEAD | grep -i '\.png$'` returns nine files, all `agents/muse/evidence/t017a-*`, and
none of the seven names; `git show --stat 9bc1784 | grep -i png` returns nothing; `loop/tasks/T-025-the-resource-bar/evidence/a11-the-completion-report.md`,
the Feature completeness and Record correctness sections; `loop/tasks/T-025-the-resource-bar/plan.md:114`.

Proposed fix: put the seven files in the tree under `loop/tasks/T-025-the-resource-bar/evidence/`, with a small script beside
them that redraws them from the built page in headless Chrome at the two viewports, in the form
`agents/muse/evidence/t017a-a4-baseline.mjs` already uses, so they can be regenerated rather than trusted. Then the record
correctness sentence is true as written. If they are not to be committed, the sentence has to say so, and A9's evidence is a
description with no file behind it.

## Architect response

Fixed in `8894548`. The six renders are in this directory - `shot-844x390.png`, `shot-393x852.png`, `strip-844x390.png`,
`strip-393x852.png`, `rail-844x390.png`, `rail-393x852.png` - with `a9-renders.sh` beside them, which builds the page and
redraws all six in headless Chrome at device scale 2. The report now names exactly those six and says why there is no card
crop: in portrait the card is not where `panels.card` puts it, so a crop cut from that box would be a picture of the wrong
thing, and the card and its army row are in the two full shots. Verified at the candidate, by running the script myself:
it produced all six files and `git status` was clean afterwards, so the committed pictures are byte-identical to what the
script draws, and `demo/index.html` rebuilt to the same bytes as well. The full shots carry the palette line under the
picture and the crops are cut before the caption is appended, so no caption reaches a drawn pixel. Looked at
`shot-844x390.png` and `rail-393x852.png`: the nine rows with their glyphs, the send row, the card's army row, and the rail
reading MAP, ARMY, NAVY, BUILD, STATS at 4x with the glyphs dropped where the label needs the width, which is A-107's rule
visible in the evidence rather than only asserted.

The renders are in the tree, at `loop/tasks/T-025-the-resource-bar/evidence/`, with the script that redraws them beside them:
`a9-renders.sh`. `git ls-tree -r --name-only HEAD | grep 'T-025.*\.png$'` lists all six.

The set is six, not seven, and the report now names exactly these: `shot-844x390.png` and `shot-393x852.png` (the built page at
scale 2, at the two sizes A9 names, with the palette line under the picture), `strip-844x390.png` and `strip-393x852.png` (the
strip, 1.5x), `rail-844x390.png` and `rail-393x852.png` (the rail, 4x). The round-4 names described pictures taken ad hoc and
included a third full shot and a chip closeup; rather than commit files whose names say nothing about how to make them again,
this round commits the six the script produces and the report names them.

How they are made, so they can be regenerated rather than trusted: `bash loop/tasks/T-025-the-resource-bar/evidence/a9-renders.sh`
runs `node demo/build.mjs`, screenshots `file://.../demo/index.html` in headless Chrome at 844x390 and 393x852 at device scale 2,
and cuts the two crops from the same screenshot at the boxes `src/ui/layout.mjs` returns for that viewport, doubled for the scale
and enlarged with point filtering. The caption is appended below the picture, so nothing in the script can move a drawn pixel.

Two things the script deliberately does not do. It does not crop the card: the portrait arrangement puts the card where
`panels.card` does not name it, and a crop from a box the drawing does not use would be a picture of the wrong thing, so the card
and its army row stay in the two full shots. It does not draw a caption inside the game's own pixels: the palette line is a band
appended under the screenshot, because a label drawn into the frame would be a change to the drawing and this round changes no
source.

I looked at all six after the script wrote them: the strip reads POPULATION, GOLD, FOOD, IRON, MINERALS, OIL, ENERGY, URANIUM,
RESEARCH and SEND with every label legible at both sizes; the landscape rail reads MAP, ARMY, NAVY, BUILD, STATS with a glyph over
each label; the portrait rail reads the same five with the glyphs dropped and the labels at full width, which is A-107's rule
drawn rather than asserted.
