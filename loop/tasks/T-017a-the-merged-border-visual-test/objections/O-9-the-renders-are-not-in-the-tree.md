# O-9 - the renders are not in the tree, so the owner's material is only on the Architect's machine

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: A5 asks for renders at 393x852, 360x800 and 844x390 at device scale 2, inspected before delivery, and the
approved plan said where they land: "They land in `agents/muse/evidence/`, named for the task and the size, so they
can be opened rather than described." They are not there. `find . -name '*.png'` at the candidate finds nothing, and
`agents/muse/evidence/t017a-renders.sh` writes to `/downloads/t017a/` on whichever machine runs it, so the three
pictures the owner is meant to judge exist only in the Architect's downloads folder.

I reproduced them from the committed script, which is how I found O-6, so the script is worth having. But a criterion
about renders that no reader of the record can open is a criterion about a claim, and the delivery to the owner needs
the files, not a script he cannot run.

Evidence: `acceptance.md` A5; `plan.md`'s A5 line naming `agents/muse/evidence/`; `agents/muse/evidence/t017a-renders.sh`
(`OUT=/downloads/t017a`); `find . -name '*.png' -not -path './.git/*'` returns nothing at the candidate.

Proposed fix: commit the three PNGs the script produces, under `agents/muse/evidence/` and named for the task and the
size, and point the script's default output there so the record and the render cannot drift apart. If the repository
should not carry binaries, say so in the plan and name the one place they will be delivered from, and attach them to
the report to Main instead, since the owner has to receive them either way.

## Architect response

Accepted: a criterion about renders that a reader of the record cannot open is a claim, not evidence.

The three PNGs are committed under `agents/muse/evidence/`, named for the task and the size:
`t017a-after-393x852.png`, `t017a-after-360x800.png`, `t017a-after-844x390.png`. `agents/muse/evidence/t017a-renders.sh`
now writes there by default instead of into a downloads folder, so the record and the render cannot drift apart, and
the label argument only chooses the file's middle word for a before/after pair. The repository carries these three
binaries on purpose: they are the picture the owner is being asked to judge, which is the deliverable of a visual test,
not an incidental artifact.
