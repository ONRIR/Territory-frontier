# O-6 - The A2 test name stated what the test no longer checked

Status: RESOLVED
Closed: fixed in `b1d6fe6`, verified by the reviewer at round 4.
Raised by: reviewer
Round: 4
Target: code
Severity: minor

Reason: A7 asks that a replacement assertion say in its name what it now checks and why the old one could not survive. The
strip's share was re-baselined to the three rows the nine-row bar needs, 90/390 = 0.2308, and the card to its share plus
the army row, 112/390 = 0.2872. The test's name still read `A2: every panel is within three percentage points of the mockup's
share and anchored to the same edge`, which is now false for two of the panels it asserts: the strip is 15 points from the
mockup's 0.077 and the card is 3.7 from its 0.25. The assertion messages said what they checked; the name did not.

Evidence: `tests/unit/hud-layout.test.mjs`, the test name at `33dfcf9`, against `SHARES.strip = 0.077` and the assertion
`Math.abs(share(panels.strip.h, vh) - 0.2308) < 1e-4` in the same test.

Proposed fix: name the test for what it now asserts, with the deviation and its reason visible in the name.

## Architect response

Fixed in `b1d6fe6`. The test is now `A2: the strip is the three rows the nine-row bar needs, and every other panel is within
three points of the mockup's share and anchored to the same edge`, and the reviewer has read it at the candidate commit.
