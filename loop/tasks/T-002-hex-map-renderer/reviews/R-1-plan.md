# Review R-1-plan - T-002-hex-map-renderer

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: 69e682d11c (plan revision 2)
Gate: PASS, and it is the old baseline - `node --test "tests/**/*.test.mjs"` runs the 55 T-001
tests because there is no `src/render/` yet: 55 pass, 0 fail. Nothing in this revision changes
`src/` or `tests/`, which is what a plan revision should look like.

Verdict: APPROVE

## What I checked

- Read the whole revision 2 diff against the plan I rejected, not the summary of it: `plan.md`,
  D-001, D-002, D-003, the new D-006, and both objection responses. `acceptance.md` is untouched,
  which is right: the eleven criteria are the requester's and the plan may not move them.
- Recomputed the O-2 fix myself rather than accepting the measurement in the response. D-001's
  corner formula is `x = (sqrt(3)/2)*size*((2q + r) + a)`, `y = size*(3r + b)/2`. I checked the
  claimed coincidence: tile (0,0)'s `(a,b) = (1,-1)` corner gives integers `(1, -1)` and tile
  (1,-1)'s `(a,b) = (0,2)` corner gives `(2*1-1+0, -3+2) = (1, -1)`, the same two integers, so the
  same expression is evaluated on both sides. I also re-derived the radius claim: the corner's
  offset from the centre is `((sqrt(3)/2)*a, b/2) * size`, whose length is
  `size*sqrt(3a^2 + b^2)/2`, and `3a^2 + b^2 = 4` for all six pairs, so every vertex is exactly
  `size` away. A1's tolerance is then only about the square root, which the plan now says.
- Checked the fix does what the criterion asks rather than what the old test asked: A2's test now
  compares the two shared vertices with `===` on both coordinates over every neighbour pair, the
  "within 1e-9" wording is gone, and the plan states the guarantee once.
- Checked O-1's fix end to end. The page the owner opens is now `demo/index.html` as the committed
  output of `demo/build.mjs`: one inline `<script type="module">`, no imports, no `src=`, no
  `href=`, no `fetch(`, so there is nothing for the browser to fetch and `file://` cannot block
  it. The transform throws on an import it cannot strip instead of dropping it. A11's test is the
  anti-drift check - it rebuilds the page in memory and compares it with the committed file byte
  for byte, and asserts the absences - so a module edited without a rebuild, or a page edited by
  hand, turns the gate red. That is a stronger A11 than the one I rejected.
- Checked that the fix did not quietly widen the task: the demo still generates a seeded map,
  gives two players tiles through `expand`, fits an 844x390 viewport and writes the SVG into the
  page, and `demo/**` is now in the architect's write scope with the reviewer read-only, which is
  the right shape for a page the architect builds and I verify.
- Re-checked the five notes from R-0 against the revision: A6's reading is stated, `fitCamera` is
  defined as `fitViewport`'s size plus the map's centre so the two cannot disagree, `playerIds`
  defaults to the sorted distinct owners, A4's map sizes are named (6x4, 24x18, 40x40), and the
  ninth-player colour is a stated rule asserted in the A8 test. All five are answered.
- Re-checked that every criterion still has a named test that would fail without the work, and
  that the acceptance mapping still points at names the test plan uses. Unchanged and correct.
- Checked the revision against the owner's UI mockup only where this task can carry it: nothing
  from the mockup may enter the repository, and this plan adds no image, flag, icon or remote
  asset anywhere - the page draws polygons from the model. The structure the mockup shows (top
  bar, leaderboard, action bar, minimap, toast, unit icons, labels) is out of scope by `task.md`'s
  own list, and no criterion here can carry it, so it belongs to a task that does not exist yet.

## Findings

No objections. O-1 and O-2 are answered in their files and I verified both fixes myself.

Notes, none blocking, all of them wording the plan should fix before the code lands:

- D-005, the decisions table and "Not doing" all still say "no build step", and the plan now has
  `demo/build.mjs` as a step the gate depends on: edit a module, forget to rebuild, and the gate
  fails. Say what is meant - no bundler, no transpiler, no toolchain, but one dependency-free
  Node script that generates the page - otherwise the approved record tells the next reader there
  is no build step in a task whose gate requires one.
- A11's test is still named "the demo page imports only local files and no network resources"
  while the page it checks has no imports at all. The name understates what the test now proves;
  the acceptance mapping points at the name, so if it is renamed the mapping has to move with it.

## Evidence

Gate on this candidate, my own run: `node --test "tests/**/*.test.mjs"` -> 55 tests, 55 pass,
0 fail (all T-001; there is no renderer code yet).

O-2, recomputed here: the corner `(1,-1)` of tile (0,0) and the corner `(0,2)` of tile (1,-1)
both reduce to the integer pair `(2q + r + a, 3r + b) = (1, -1)`, and `3a^2 + b^2 = 4` for all
six `(a,b)` pairs, so both the bit-identical guarantee and the exact radius follow from the
formula rather than from a tolerance.

O-1: `plan.md` revision 2 and D-006 define the page as a build artifact; the A11 test rebuilds it
with `buildPage()` and compares byte for byte, which is the check my R-0 objection said was
missing.

Acceptance: nothing ticked at plan stage. There is no code to verify yet.
