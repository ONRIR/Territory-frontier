# O-9 - The page he can open cannot give A6 a real first and last minute at 3,888 hexes

Status: OPEN
Raised by: reviewer
Round: 5
Target: code
Severity: major

Reason: A6 asks for the first minute and the last minute of the run, with the figures at the density his 70 ms drawing figure was
measured at, 3,888 hexes. `demo/front.html` defaults to 432 hexes, where I measured the front at 219 of 400 owned after 19.4 s at
about 11 hexes a second: the whole map is taken in roughly 35 s, so its two windows are about half the run each and neither is a
minute (R-5, section on what a reader of the recording should know). The 3,888 map is reached only through `?size=3888` in the
address, and he opens the page from a file manager on the phone, where the address cannot be edited. So the page he can open cannot
produce the figures A6 names at the density it names. The code is right; the way in is missing.

Proposed fix: add `demo/front-3888.html`, the same page with the large map chosen, built by `demo/build.mjs` as its own output beside
the other two (a small change to the builder), `demo/front.html` unchanged byte for byte, and a test that the variant is the
build's own output, that it selects the 72 x 54 map without any address, and that `demo/front.html` is untouched. Then I check it in
a browser the way I checked the first page.
