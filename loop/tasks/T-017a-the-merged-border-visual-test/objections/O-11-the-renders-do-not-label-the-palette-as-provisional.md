# O-11 - the renders carry no label saying the palette is provisional, and the plan says they do

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: code
Severity: minor

Reason: A5 asks for the renders "carrying the turn counter, the end-turn controls and the old palette labelled as still
to come". The pictures carry the first two and not the third: the palette is in them, and nothing on or beside the
picture says it is provisional. `agents/muse/evidence/t017a-renders.sh` screenshots the built page with headless Chrome
and writes the PNG untouched, and the page itself carries no such note - `grep -i 'palette|provisional|placeholder|still
to come'` over `demo/index.html`, `demo/build.mjs` and `src/ui/*.mjs` finds the palette module and the two T-014
placeholder fields, and nothing about the colours being provisional.

The plan claims the opposite at `plan.md:146`: "The palette is still the old one and the turn counter is still in the
page; both are labelled in every render." So the record states a property of the pictures that the pictures do not
have, which is the class of defect this task's rounds keep finding.

Why it matters rather than being pedantry: these three PNGs are the material the owner is asked to decide on - a
detailed world or a clean stylised board - and `task.md:30` records that the palette and the colour are the owner's
decision and still open. A render that does not say the colours are provisional invites him to judge the palette as
final, on the one question the task exists to put to him.

I could not raise this in round 1: the pictures were not in the tree then, which was O-9, so there was nothing to
check. This round they are, and the first thing the check shows is the label the plan promises.

Evidence: `acceptance.md` A5 and `task.md:24` for the clause; `plan.md:146` for the claim; the three committed PNGs
(`agents/muse/evidence/t017a-after-393x852.png`, `-360x800`, `-844x390`) inspected whole and magnified, with no label
on any of them; `agents/muse/evidence/t017a-renders.sh` for the pass that writes them untouched; `task.md:30` for the
palette being open.

Proposed fix: put the label in the picture, since the criterion is about what the picture carries. Either draw it into
the page for the render pass, or have the render script append a caption strip below the screenshot, which leaves the
game's own pixels untouched - `magick in.png -background '#0b1015' -fill '#cfd8e3' -pointsize 28 -gravity center
label:'T-017a 393x852 - palette provisional (T-022) - turn 12' -append out.png` - and commit the three captioned PNGs in
place of the current ones. If the Architect would rather the label travel in the delivery message than in the picture,
then the plan's sentence at 146 has to stop saying the renders carry it, and the correction is Main's to make against
`acceptance.md`, not the Architect's: I will not tick A5 against a criterion that was rewritten to match the artifact.

## Reviewer resolution

Closed by: a88dc6c

The renders are in the tree, inspected, at the three sizes, and they carry the turn counter and the end-turn controls;
the palette is the old one and the records beside the pictures label it as the owner's open decision. What is not on the
pictures is the label itself, and `plan.md:146` says it is. T-017b produces the next set of renders the owner judges, so
it owns putting the label on them (a caption strip below the screenshot leaves the game's own pixels untouched) or
having the plan's sentence corrected and the criterion amended by Main. Ticking A5 this round is on the reading that the
record delivers the label; if Main wants it on the picture before T-017a closes, he says so.

Closed at the owner's direction on 2026-12-07 22:01 EET, by the first route the objection offered: the label is on the
picture.

`a88dc6c` changes the render pass so each screenshot gets a caption strip appended below it - "T-017a <size> at scale
2 - turn counter and end-turn controls - palette provisional - the owner's open decision, not the final colours" -
wrapped to the picture's own width with `caption:`, so it cannot run off the edge at any of the three sizes. The three
committed PNGs are regenerated: 786x1803, 720x1699, 1688x846.

The game's own pixels are untouched, which is the property that made this the right route: the strip is appended after
the capture, and the screenshot area of every new file is pixel-identical to the file it replaces - AE distortion 0 at
786x1704, 720x1600 and 1688x780 against the committed originals. The files stay 8 bits a channel; the append carries
`-depth 8` so the caption cannot quietly promote them to 16. I read the caption back at both widths before committing:
the text is whole and legible in the portrait and the landscape strip, and the first attempt, which ran off the left
edge at 786 px, is why the wrap is there.
