# D-010 - The page draws through one exported function, and the test calls the same one

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect (revision 2, answering O-7)

A5's third clause is the join between its two halves: the page must draw one leaderboard row per
nation the map actually has. Round 1 wrote that as "the built page, run, has one row per player",
and there was no mechanism behind it. `demo/index.html` is a string, a `node --test` process has no
document, and the one page test in the repository compares the file with `buildPage()` and greps
it - so the test as named would have been a grep in disguise, passing on a page that draws nothing.

So the page's drawing is a function call. `src/ui/screen.mjs` exports:

- `DEMO` - the demo's world and viewport: 24x18, seed 7, two players, 844x390, turn 12;
- `demoWorld(config)` - the map and the two expanded territories, built by the same code every
  time, so the page and a test build the same world;
- `demoScreen({ map, ownership, turn, viewport })` - snapshot, layout, fitted camera, scene,
  drawing, in that order, returning the page's whole SVG string.

The page's script is then one statement - `document.getElementById('map').innerHTML =
demoScreen(demoWorld(DEMO))` - and the A5 join test calls `demoScreen(demoWorld(DEMO))` and counts
the leaderboard rows in what comes back.

The alternative was to execute the inlined page script in a `vm` with a stubbed document. That
works, and this repository already does it once for T-002's page, but it tests the page as text
that happens to be executable rather than the code the page runs. Calling the export is smaller,
has no second environment to keep working, and cannot drift: there is one function, and both sides
call it.
