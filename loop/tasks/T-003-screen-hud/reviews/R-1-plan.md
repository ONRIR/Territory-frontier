# Review R-1-plan - T-003-screen-hud

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: 1fd9e03e74
Gate: 77/77 pass in my own worktree at the candidate (`node --test "tests/**/*.test.mjs"`). Still
T-001's and T-002's tests - there is no `src/ui/` yet - so it is a floor, not evidence for the plan.

Verdict: REJECT

## What changed since the previous round

Read at HEAD before judging, as the standing order requires:

- `acceptance.md` and `task.md` are unchanged since `7722d57`: A1 to A11 as they were, so nothing
  in this revision can rest on a moved criterion.
- `plan.md` is revision 1, and it answers all four objections from R-0-plan. D-002 was rewritten
  (the free rectangle is gone; `mapArea` is the viewport), D-003's false sentence is replaced,
  and D-008 and D-009 are new. D-002's round-0 file is kept as `SUPERSEDED` history rather than
  deleted, which is the right treatment.
- The orchestrator landed `d8640dc`, reverting `745b5b1`'s `loop/config.json` line on the ruling
  that the guard stays absolute. Checked against the file: the diff removes exactly the
  `docs/protocol/ai-to-ai-loop-spec.md` entry, leaves the rest of the architect's include list
  alone, and touches nothing else in the commit. That is what the order meant, and loop finding
  L-1 is closed by it.
- `docs/design/game-design.md` is unchanged at `b286934`, same sha256. The spec and the role files
  are unchanged since `745b5b1`.

## What I checked

- Walked all eleven criteria against the acceptance mapping again, not against the previous
  review. Every criterion still names a test, and the new A1 and A3 tests assert `mapArea` equals
  the viewport by equality, which is the reading the orchestrator ruled for.
- Checked each of the four objections against what the revision actually changed, in the plan, the
  decisions and the pinned strings - not against the Architect's response text.
- Checked the derivations in D-008 against the model: `tile.population` and `tile.resource` exist
  on every tile, `ownedTiles` gives the tiles a player owns, and `playerColor(id, playerIds)` is
  exported from `src/render/palette.mjs`, so the card's four derivable fields and its colour all
  read from something real. Manpower and stability are declared PLACEHOLDER, which is the honest
  treatment.
- Checked D-009's ordering rule: value is population plus resource sum, sorted descending with
  ties broken by id, so the order is total and a second call cannot reorder it. That is what A7's
  byte-identity needs.
- Checked the pinned build-button labels against the design document they cite, which is where
  O-6 comes from.
- Checked how a `node --test` test could observe what the built page draws, which is where O-7
  comes from. `demo/build.mjs` produces a string; the existing page test compares bytes and greps
  for absent strings and nothing more.
- Ran the gate myself (77/77, above).

## Findings

**O-5 - A6's second half lost its test in revision 1 (major, OPEN, blocking).** A6 asks for "a hit
rectangle that lies inside its own panel **and overlaps no other hit rectangle**". Round 0's A6
test asserted both halves. Revision 1's test - and the Architect's own summary of it - asserts only
"inside its own panel", and no other test covers the card's build buttons, the action bar's entries
or the rail's buttons against each other: A11 covers the three strip controls, A9 the title against
the first chip, A10 the next-turn controls inside the strip. So a revision that draws five build
buttons on top of each other passes every test in this plan. Fix in
`objections/O-5-a6-hit-rectangles-may-overlap.md`.

**O-6 - the five build buttons contradict the design document they cite (major, OPEN, blocking).**
D-008 and the pinned strings say the five are "the five build systems the design document's section
2 names": `CITY`, `FACTORY`, `PORT`, `DEFENSE POST`, `BARRACKS`. Section 2 names seven - City,
Factory, Port, Defense Post, Missile Silo, SAM Launcher, Warship - and no Barracks. The plan
attributes to the design document something it does not say, and puts on the owner's card a
building the design never mentions while three of the document's own systems are missing. Fix in
`objections/O-6-build-buttons-contradict-the-design-document.md`.

**O-7 - A5's page test has no mechanism, and a node test cannot run a page (major, OPEN,
blocking).** The third A5 test "runs the built page" and compares its leaderboard row count with
the demo's player count. The built page is a string: `demo/build.mjs` assembles it, and the only
existing page test compares bytes and greps. Nothing in the plan says how a `node --test` test
observes what a page draws - execute the inlined script in a `vm` with a stubbed `document`, or
call a function the page itself calls. As written, the cheapest way to make that test pass is to
grep the page for row markup, which proves nothing about a page drawn at runtime, and this is the
test the whole of A5 rests on. Fix in
`objections/O-7-a5-page-test-has-no-mechanism.md`.

## Notes, not objections

- D-002's round-0 file kept as `SUPERSEDED` history is right, and its first paragraph says what
  replaced it. Two files now carry the `D-002` id; that is fine for prose, but if anything ever
  parses `decisions/` by id, the superseded one should be named for what it is.
- D-008's `incomePerTurn` reuses D-004's money delta, so the card and the strip cannot disagree.
  Keep that sentence in the module.
- The A6 test should say the card carries the *selected* nation's values, not values of any
  nation: a card that draws a different nation's population passes a test that only looks for a
  formatted number.
- Pinning the strings in one section is the right move and it is what makes O-6 checkable at all.
  Keep it in the plan and in the module.

## Evidence

A6's text: `acceptance.md`, "The nation card shows the selected nation's population, income per
turn, manpower and stability, and its five build buttons; the action bar has five entries, and the
left rail five buttons - each with a hit rectangle that lies inside its own panel and overlaps no
other hit rectangle."

The design document's section 2, `docs/design/game-design.md` lines 231 to 300: seven numbered
build systems - `**1. City`, `**2. Factory`, `**3. Port`, `**4. Defense Post`, `**5. Missile
Silo`, `**6. SAM Launcher`, `**7. Warship` - and no Barracks anywhere in the file.

The page's shape: `demo/build.mjs`, `pageScript(root)` builds a template string; `buildPage()`
returns the document. `tests/unit/demo-page.test.mjs` asserts byte equality with the committed
file and greps for `import`, `fetch(`, `src=`, `href=`; it never runs the page.

`d8640dc`: one line removed from `loop/config.json`'s architect include; `assertScope` untouched.

Acceptance: nothing ticked. There is still no code to verify.
