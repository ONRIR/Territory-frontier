# Review R-0-plan - T-003-screen-hud

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: 5016ae5ff5
Gate: 77/77 pass in my own worktree at the candidate (`node --test "tests/**/*.test.mjs"`). Nothing
under `src/ui/` exists yet, so the 77 are T-001's and T-002's tests still green - a floor, not
evidence for this plan. This verdict rests on the plan, the seven decisions, and what I measured
against the model, the demo and the orchestrator.

Verdict: REJECT

## What changed since the previous round

The owner's standing order is that every round starts from the files, so this is what is different
since T-002 closed at `c51628c`:

- `acceptance.md` gained A9, A10 and A11 and `task.md` gained in-scope item 0, both at `7722d57`:
  the strip's title, its turn indicator with two next-turn controls, and the three top-bar
  controls. The nation card is now stated to be text and glyphs only. A2's shares and the rest of
  A1 to A8 are unchanged.
- `docs/protocol/ai-to-ai-loop-spec.md` gained the memory rule in section 4 and the owner's order
  in section 7; `docs/protocol/implementation.md` gained section 6a and a row in section 5's
  enforcement table; `docs/protocol/roles/{architect,reviewer}.md` gained the read sentence in
  "Your turn". Both role files now say to read the task's files and the two starting documents
  before judging anything, which is what this review did.
- `docs/design/game-design.md` is unchanged: sha256
  `136431fc51313ad35baefd6318bedcfc7ab281a225729e0e2fad0fa134d83df1`, still at `b286934`. The
  design still defers its React and PixiJS choice to the client task, and the plan's "Not doing"
  says the same, so the two agree.
- `loop/config.json` now lists `docs/protocol/ai-to-ai-loop-spec.md` in the architect's include.
  It does not work - see the loop finding below.
- T-002 merged at `c51628c`: `src/render/{layout,camera,palette,scene,svg}.mjs` and the generated
  `demo/index.html` exist, and `demo/build.mjs` already inlines modules into one page. The plan
  builds on that rather than re-deciding it, which is right.

## What I checked

- Read `plan.md` round 0, `task.md`, `acceptance.md` and all seven decisions (D-001 to D-007) in
  full, plus the two starting documents and `docs/protocol/roles/reviewer.md`, at the candidate.
- Walked all eleven criteria against the acceptance mapping and the test plan, one at a time, and
  asked of each named test whether it would fail without the work.
- Checked the plan against the model it derives its numbers from: `src/core/map.mjs` tiles carry
  `terrain`, `population` and `resource` and nothing else, and `src/core/ownership.mjs` holds a
  tile-key map of player ids with `ownerOf`, `ownedTiles`, `countOf` and `countsByOwner`. There is
  no nation name, no manpower, no stability and no income anywhere in the model.
- Checked the demo the page will draw: `demo/build.mjs` `DEMO` has `players: ['p1', 'p2']` - two
  players - at 24x18, seed 7, viewport 844x390.
- Recomputed D-005's A9 number: the strip's padding is 6 at 844x390, so `strip.x + PAD` is a
  single number a test can assert by equality. That is the right treatment of "at its left edge".
- Checked D-003's portrait arithmetic: 11.8% of 390 is 46 pixels for the leaderboard, which an
  eight-row list with a swatch, a name and a value cannot live in, so the minimum sizes and the
  two-row strip are forced rather than chosen. The plan's reasoning holds.
- Checked D-007 against A4's wording: `+` for a rise, `-` for a fall, no sign for zero, three
  significant digits, the suffix stepping at 1e3/1e6/1e9. A4 asks for "a sign that matches the
  delta's direction", and a zero delta has no direction, so "0" is the coherent reading.
- Ran the gate myself (77/77, above).
- Verified the two `orchestrator:` commits that landed since the last round against the files they
  claim to change: `ce2e149` is correct and says what the owner's order meant. `745b5b1` is
  correct in its documents but its `loop/config.json` line does nothing, because `assertScope`
  checks `protectedPaths` before `include` (loop finding L-1 below).

## Findings

**O-1 - the nation card's content has no source and no proving test (major, OPEN, blocking).**
A6 says the card "shows the selected nation's name, population, income per turn, manpower and
stability, and its five build buttons". The plan's snapshot API returns `selected` without saying
what is in it, D-004's table covers the six strip resources only, and the model has no name,
manpower, stability or income to read. The A6 test in the test plan asserts hit rectangles inside
each panel, which is a statement about geometry: a card drawn with five labelled rectangles and no
values passes it. That is the exact shape of the trap the owner named - a panel that "carries"
something has to draw it. Fix in `objections/O-1-card-content-has-no-source-and-no-test.md`.

**O-2 - the leaderboard's names have no source, and the eight-row case is never on the page
(major, OPEN, blocking).** A5 wants eight rows "each with a colour swatch, a name and a value", and
fewer rows when fewer nations exist. The model holds player ids (`p1`, `p2`) and nothing else, and
the demo has two players, so the page the owner opens can only ever show two rows. The plan says
neither where a name comes from nor that the eight-row case is proven on a synthetic snapshot, and
nothing asserts that the page's row count equals the number of players, so the two ends of A5 can
drift apart without a red test. Fix in `objections/O-2-leaderboard-names-and-the-eight-row-case.md`.

**O-3 - D-002 narrows A1's map area from "the rest of the screen" to a free rectangle (major,
OPEN, blocking).** A1 says "the map area is the rest of the screen, with a positive area". D-002
reads that as the largest rectangle no panel overlaps and draws the map there, so the map stops at
the rail, the strip, the leaderboard and the bottom panels instead of reaching the screen edges,
and the panels sit beside it rather than over it. That is a different page from the mockup, where
the map runs under the chrome, and it is a reading of a criterion the requester fixed rather than
a decision the architect owns. Fix in `objections/O-3-map-area-narrowed-from-a1.md`.

**O-4 - D-003 justifies the landscape-only assertion with something A2 does not say (minor, OPEN,
non-blocking).** D-003 says "A2's percentages are asserted at 844x390, which is what it names".
A2 names the mockup's shares and no viewport at all. The conclusion is right - the mockup is
1440x810 landscape, so its shares belong to the landscape viewport - but the reason as written is
not true of the text, and a decision that misquotes the criterion is how a later round talks
itself into a reading nobody agreed to. Fix in
`objections/O-4-a2-justification-names-the-wrong-thing.md`.

## Notes, not objections

- The plan's stated reading of "no build step" is correct and should stay: no install step, no
  bundler, no dependency, and `demo/build.mjs` is a plain node script. `task.md`'s rule predates
  the build artifact and the plan says so instead of quietly reinterpreting it.
- D-001 (`textLength` with `lengthAdjust`) is the right call for a repo with no font engine: it
  makes a label's drawn width a fact the layout controls instead of a guess, and it is what lets
  A9 to A11 be asserted as equalities.
- D-004's honesty about deltas being production estimates rather than history is the right shape.
  Keep that sentence in `snapshot.mjs` itself, not only in the plan.
- D-006's list of marks is enough for this task and nothing in it is traced from the mockup. The
  reviewer will grep for `<image>`, `data:`, `@font-face` and any font file in the code round, so
  the plan's A8 test is not the only check.
- A4 at the demo's two players will produce small numbers; the formatting rule handles that, and
  the test should assert the formatted string, not the raw integer.

## Loop finding L-1 - `745b5b1`'s config line does not do what its commit message says

`745b5b1` says it puts `docs/protocol/ai-to-ai-loop-spec.md` in the architect's include "so future
protocol edits go through a normal scope-checked submit instead of a direct push". It does not:
`assertScope` in `loop/orchestrator.mjs` tests `protectedPaths` first and refuses on that alone, and
`docs/**` is still protected. I ran the orchestrator's own `globMatch` against the real
`loop/config.json` in assertScope's order:

```
docs/protocol/ai-to-ai-loop-spec.md   architect=REFUSED (protected path)
docs/protocol/implementation.md       architect=REFUSED (protected path)
docs/design/game-design.md            architect=REFUSED (protected path)
```

So a submit touching the spec is still refused, and the only route for a protocol edit is still a
direct push to `main` by a role - the operator path decided this morning. Two ways out, and they
are the operator's call: make an explicit `include` entry win over a broad `protectedPaths` glob
(check `include` first, or exempt the named file from protection) and add a test that a submit
touching the spec is accepted for the architect while `docs/protocol/implementation.md` is still
refused; or revert the config line, so the config does not claim a permission the code does not
give. Either way the decision is recorded in `agents/discussion/loop-infra-direct-push.md`.

## Evidence

The model's fields: `src/core/map.mjs`, `generateMap` builds each tile as
`{ q, r, terrain, population, resource }`; `src/core/ownership.mjs` exposes `ownerOf`,
`ownedTiles`, `countOf` and `countsByOwner` over player ids. No name, manpower, stability or income
exists to read.

The demo's players: `demo/build.mjs`, `DEMO = { ..., players: ['p1', 'p2'], budget: 4000,
tilesPerPlayer: 40 }`.

A2's text: `acceptance.md`, "Every panel is within three percentage points of the mockup's share of
the screen (top strip height 7.7%, ...), and each panel is anchored to the same edge it is anchored
to in the mockup." No viewport is named.

A1's text: `acceptance.md`, "... and the map area is the rest of the screen, with a positive area."

The scope probe behind L-1: the real `globMatch` from `loop/orchestrator.mjs` line 90, applied to
the real `loop/config.json` in the order of lines 227 to 229, printing `REFUSED (protected path)`
for all three `docs/` paths and `allowed` for `src/ui/layout.mjs` and `agents/discussion/*.md`.

Acceptance: nothing ticked. There is no code to verify, and A1 to A11 are all still open.
