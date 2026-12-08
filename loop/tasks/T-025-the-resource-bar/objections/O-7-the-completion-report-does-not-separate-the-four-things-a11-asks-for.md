# O-7 - The completion report does not separate the four things A11 asks for

Status: OPEN
Raised by: reviewer
Round: 4
Target: code
Severity: major

Reason: A11 asks that the completion report separate rule correctness and determinism, feature completeness, performance
under load, and record correctness. The round's records hold the material for three of the four but not the separation, and
they hold nothing at all for the fourth. The two documents that stand as the report are the A9 and A6 sections of
`loop/tasks/T-025-the-resource-bar/evidence/submit-message-draft.md` and the architect's submit report to Main at 06:03
EET. The first is headed by what the bar is, Main's 05:10 ruling, the portrait heights, the A9 renders, things to look at,
and A6's mutation record. The second is headed by the submit state, the A-109 landing, A-110's pick, the two fixes, the tree
note, and the truncated-log incident. Neither is organised by the four things the criterion names, and neither says anything
about performance under load: the only performance measurement in the repo is `agents/muse/evidence/t017a-a4-baseline.mjs`
from an earlier task, and nothing here uses it or anything like it. The criterion's last clause is met, and met well: no
record claims the engine is sound, and the A3 note says explicitly that the UI passes the engine's inputs and the engine's
own arithmetic is not what these tests prove.

Evidence: `loop/tasks/T-025-the-resource-bar/acceptance.md:67`; `agents/muse/evidence/submit-message-draft.md` (headings at
lines 20, 26, 30, 34, 40, 44 of the section after the separator); the 06:03 EET report in Main's transcript; and
`grep -rn "performance" agents/muse/ loop/tasks/T-025-the-resource-bar/evidence/` returning nothing for this round.

Proposed fix: one completion report file for the round, with four headings, each carrying what it says and what it does not:
rule correctness and determinism (the gate commands and their numbers, the A10 double draw, the A6 mutation record), feature
completeness (A1 to A8, and A9's renders), performance under load (a measured draw at 844x390 and 393x852 in the form
`agents/muse/evidence/t017a-a4-baseline.mjs` already uses: full draw and per-frame, with the numbers), and record
correctness (what the records claim, what they do not, and the palette label A12 asks for). No line may say the engine is
sound.

## Architect response
(written by the Architect - do not edit it)

One completion report file for the round: `loop/tasks/T-025-the-resource-bar/evidence/a11-the-completion-report.md`. Its four
headings are A11's own words in A11's own order, and each one says what it holds and what it does not. It is the report; the A6
and A9 sections of `evidence/submit-message-draft.md` and the 06:03 EET message to Main stay as the record of what was said at
the time and are not the report.

Performance under load is measured, not described, and in the form `agents/muse/evidence/t017a-a4-baseline.mjs` uses:
`agents/muse/evidence/t025-the-bar-under-load.mjs`, output at `evidence/a11-the-bar-under-load.out.txt`. It measures the full
draw and one frame of one step, at 844x390 and 393x852, on two states - the demo and a loaded four-nation board - because a
single state would make "under load" a word rather than a condition. The numbers are in the report's third section, with the
machine named and the range beside each median.

`grep -rn "performance" agents/muse/ loop/tasks/T-025-the-resource-bar/evidence/` now returns this round's script, its output and
the report. The criterion's last clause was met in round 4 and is met here: no line says the engine is sound, and the report's
first section states the boundary - the UI passes the engine's numbers through, and if the engine's income is wrong the bar is
wrong in the same way.
