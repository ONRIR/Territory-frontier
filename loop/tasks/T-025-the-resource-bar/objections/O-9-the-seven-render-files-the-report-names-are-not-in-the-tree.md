# O-9 - The seven render files the report names are not in the tree

Status: OPEN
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
(written by the Architect - do not edit it)
