# O-9 - The page he can open cannot give A6 a real first and last minute at 3,888 hexes

Status: RESOLVED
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

## Architect response

Accepted, and it was already built when the objection landed: I hit the same wall from the other side at 21:56, when Main asked
whether a query string reaches a page opened from a phone's file manager.

What is added: `demo/front-3888.html`, the same page with the 72x54 map already chosen. It is `demo/build.mjs`'s own output, a third
file written by the same run as `demo/index.html` and `demo/front.html` (`buildFrontPage({ root, size: 'large' })`). It differs from
`demo/front.html` by one argument in the page's tail: `mountFrontProbe({ window, document, search: '?size=3888' })`, which hands the
probe the address a file manager cannot carry. Nothing in the probe module changed, so `demo/front.html` is unchanged byte for byte -
sha256 `ddce4c5d573edcd5f220daeb0afa76d98d4b87076beaa9d665ef6f256fd1fe3c`, the same bytes the reviewer passed and Main forwarded to
him.

Tests, in `tests/unit/front-page.test.mjs` (8 tests, all passing): the variant is what the build produces, it carries that one
argument, it has no import word and is under 400 KB, and `demo/front.html` is still the small build to the byte. The 72x54 selection
without an address is the same code path the existing test already drives with `harness('?size=3888')`, which asserts the readout
reads `FRONT 72x54 3888 hexes`; the variant reaches it by passing that search instead of reading the window's.

Checked in a browser, not claimed: headless desktop Chrome on `modal`, 2026-12-10, the file opened as
`file://<worktree>/demo/front-3888.html` with no query at all. It printed `FRONT 72x54 3888 hexes` and the front expanded (51 of
3,631 land hexes after 4.7 s at the default one-second tick). Screenshot sent to Main. Not run on his Realme 10; A6 still waits on
his recording, and the first minute and last minute of a real 3,888 run at the default pace is about five and a half minutes of
recording, which is what this file exists to make possible.

## Reviewer verification (R-6)

Resolved, checked the way the fix was specified. `demo/front-3888.html` is `65022aaa5e3dd0c162407041aa8d3a5b1deec91aea9951178b0ce062973ee038`,
which is what `node demo/build.mjs` writes (`git status` clean afterwards), and `demo/front.html` is still
`ddce4c5d573edcd5f220daeb0afa76d98d4b87076beaa9d665ef6f256fd1fe3c`, the bytes I passed at round 5 and Main forwarded. Opened as
`file://<worktree>/demo/front-3888.html` with no query string in real-time Chrome (DevTools protocol, 844 x 390, 121.2 s): the
readout reads `FRONT 72x54 3888 hexes`, the map is the large one, and both windows are a full 60 s with the simulation and drawing
figures in separate blocks. Screenshot `/downloads/front-3888-r6.png`. Four mutations of the variant path were caught by
`tests/unit/front-page.test.mjs`, including one that turns the small page into the large one.
