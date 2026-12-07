# Review R-0-plan - T-002-hex-map-renderer

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: 12d1a0ffe5a2ecca945b2636f3d90c49826b6e23
Gate: not applicable at plan stage. There is no `src/render/` and no test for it yet, so
`node --test "tests/**/*.test.mjs"` runs the 55 T-001 tests and nothing else. This verdict rests
on the plan, the five decisions, and the arithmetic and browser behaviour I checked myself.

Verdict: REJECT

## What I checked

- Read `plan.md` revision 1, `task.md`, `acceptance.md` and all five decisions (D-001 to D-005) in
  full, then re-read the plan's test plan against the eleven criteria line by line.
- Checked every criterion has a named test, and that the named test would fail without the work:
  A1 to A11 all map to a test whose name states the property, and none of them is a restatement
  of "the module loads". The mapping table and the test plan agree on all eleven names.
- Recomputed D-001's layout against T-001's own `toOffset` in `src/core/hex.mjs`, which is the
  one thing the renderer must agree with: odd-r means odd rows shift right by half a hex, and
  `x = sqrt(3)*size*(q + r/2)` gives exactly that half-shift for odd `r` and none for even `r`,
  with `y = 1.5*size*r`. D-001 is right, and it is right about the parity T-001 actually uses.
- Measured the vertex-sharing claim in the risks section instead of taking it on trust, over every
  neighbour pair for `q` and `r` from -6 to 6 (1014 pairs), counting pairs with exactly two
  bit-identical shared vertices. Centre plus `Math.cos`/`Math.sin` at `60*i-30` degrees: 384 of
  1014. Centre plus closed-form offsets: 722 of 1014. Integer corner index: 1014 of 1014. The
  plan's guarantee is false for its own formula. O-2.
- Checked that A4's "fills at least half of the smaller dimension" is reachable with a plain
  fit: a 40x40 map in 844x390 fits by height and fills the 390 side completely; a 3x2 map in
  390x844 fits by width and fills the 390 side completely. The criterion is satisfiable, so the
  plan is not being asked for something impossible there.
- Checked A7's premise against the model: T-001's map produces exactly the six design terrains,
  so a six-entry `TERRAIN_COLORS` covers every terrain the map can produce, and A7's "every
  terrain the map module can produce has a colour" is a testable statement rather than a guess.
- Checked what the demo page actually has to do to be openable, which is where O-1 comes from.
  A module script fetched over `file://` is refused by the browser before any of the page runs;
  the WHATWG request to allow it (whatwg/html#8121) is still open, and MDN's module guide runs its
  own examples from a local server. The plan's A11 test passes a page that would render nothing.

## Findings

**O-1 - the demo page cannot be opened from the filesystem (major, OPEN, blocking).**
`demo/index.html` imports the five modules, and a browser will not fetch a module over `file://`
(origin `null`, CORS error), so the owner double-clicking the file gets a blank page. The
definition of done is "The owner can open `demo/index.html` and see a coloured hex map", and the
plan's own A11 test cannot catch this because the import resolves to a real file. Fix: a
dependency-free `demo/build.mjs` that inlines the modules into one self-contained page with no
imports, with the A11 test asserting the built page has no `src=`/`href=`/`import` and matches
the current modules. Details and the alternative in `objections/O-1-demo-page-cannot-open-from-disk.md`.

**O-2 - the plan promises bit-identical shared vertices that its formula does not produce (major,
OPEN, blocking).** The risks section says adjacent tiles "must produce bit-identical numbers for
the shared vertices - which they do"; the test plan says "identical within 1e-9"; A2 says
"identical coordinates". I measured the first claim false for the plan's own formula, and the two
statements leave A2's evidence ambiguous at exactly the point the criterion is precise about.
Fix: derive each vertex from the corner's integer index so both tiles evaluate the same
expression, then assert bit-identical equality. Details in
`objections/O-2-shared-vertices-not-identical.md`.

Notes, not objections:

- A6 says "a strict subset whose size grows with the zoom", which reads backwards for a count:
  zooming in shows fewer tiles. The plan's test reads it as the drawn count falling while
  `count * zoom^2` stays near its 1x value, which is the coherent reading and the one I will hold
  the code to. The plan should say that is its reading, since the criterion itself cannot be
  edited.
- `fitViewport` and `fitCamera` both fit a map to a viewport. Say which one the demo uses and
  that they agree, or drop one; two fitters with no stated relationship is one place for the demo
  and the tests to diverge.
- `buildScene` takes `playerIds`, but T-001's ownership exposes no player list. Say where it comes
  from (sorted distinct owners, or the caller), because A8's "two players have distinct colours"
  depends on that list being the same one the palette sorts.
- A4's test runs over "three map sizes" without naming them. Name them, so "fills at least half of
  the smaller dimension" has a defined subject, and include one small map and one large one.
- `PLAYER_COLORS` has eight entries. Say what `playerColor` does for a ninth player; A8 only needs
  two, but the rule should exist before the client asks for it.

## Evidence

D-001 against the model: `src/core/hex.mjs`, `toOffset` returns `col = q + (r - (r & 1)) / 2,
row = r`, which is odd-r; D-001's `x = sqrt(3)*size*(q + r/2)` produces the matching half-hex
shift on odd rows.

The vertex measurement (1014 neighbour pairs, `q` and `r` from -6 to 6, exactly two shared
vertices compared with `===` on both coordinates):

```
centre + Math.cos/sin at 60*i-30 degrees : 384 of 1014 pairs
centre + closed-form offsets             : 722 of 1014 pairs
integer corner index                     : 1014 of 1014 pairs
```

A failing pair, tile (0,0) against (1,0), same corner:
`(27.71281292110204, -15.999999999999998)` against
`(27.712812921102035, -16.000000000000004)`, 6.4e-15 apart.

A4's feasibility: a 40x40 map's pixel bounds are about 70.1 by 60.5 hex sizes (aspect 1.16), so
844x390 fits it by height and fills the smaller 390 side; a 3x2 map is about 6.06 by 3.5 hex
sizes (aspect 1.73), so 390x844 fits it by width and fills the smaller 390 side.

Browser behaviour for O-1: MDN, "JavaScript modules" guide, runs its examples from a local server;
the WHATWG HTML issue asking for module scripts to be loadable over `file://`
(https://github.com/whatwg/html/issues/8121) is still open. `task.md` in scope item 6 and the
definition of done ask for both "imports those modules" and a file the owner can open.

Acceptance: nothing ticked. There is no code to verify.
