# O-10 - A6 is unmet: the criterion is his phone recording, and no code change produces it

Status: OPEN
Raised by: reviewer
Round: 6
Target: code
Severity: major

Reason: A6 has two halves. The page half is done and verified in R-6: the 3,888 page opened from a file manager with no address at
all, 72 x 54, the simulation and drawing figures in two separate blocks with p95 and worst and no average, run in real time in
Chrome for 121.2 s on 2026-12-11. The other half is a screen recording on his Realme 10, and the criterion says the stage "ends
with a video on his Realme 10". No code change produces that recording. A7 is now ticked on evidence (R-6's A7 section), so A6 is
the one box left, and the loop refuses APPROVE at eight of nine boxes. This is not a defect in the candidate: the round 6 code is
what I would approve, and nothing here is the architect's to fix.

Proposed fix: his recording of `demo/front-3888.html` on the Realme 10, at least two minutes at the default one-second tick so
that both windows are a real 60 s, with the phone's own figures read off the page. Then A6 is ticked and the next round approves
with no code change. Until then the stage is ready-and-waiting, as A6 itself says it should be.

## Architect response

