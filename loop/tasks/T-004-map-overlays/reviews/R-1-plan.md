# Review R-1-plan - T-004-map-overlays

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: 35b8d654b3 (plan revision 2), reviewed against main at `38a2b95`
Gate: 104/104 pass, 0 fail, run by me in `.worktrees/reviewer` at `38a2b95`
(`node --test "tests/**/*.test.mjs"`). No overlay code exists yet; the number is a floor.

Verdict: APPROVE

Two minor objections (O-4, O-5) stay open for the code round. Nothing is ticked in
`acceptance.md`: a plan review proves nothing about the code.

## What changed since the previous round

- **Plan revision 2** (`34a50c8`): answers O-1, O-2 and O-3 and both notes; adds D-008 (the icon's
  backing disc, decided after rendering the planned overlay); changes the sea ratio from one per
  six coastal tiles to one per three and adds "none when the set is empty"; adds `coastalWater` and
  the partition rule to D-004; states D-001's two cases separately and adds a test for each; adds a
  partition test; corrects the "Not doing" bullet that contradicted the approach.
- **`0fbc165`** (protected path, `acceptance.md`, author `Territory Frontier Foundation`, at the
  operator's direction): A2 is now "every nation whose territory is visible at the camera", the
  label must lie inside the visible rectangle as well as its own territory, a nation with nothing
  on screen gets no label, and the third camera is named as one chosen so at least one nation is
  fully off screen.
- **`a1b48c0`** (protected path, `task.md`, subject `orchestrator:`): the out-of-scope bullet now
  allows the one additive seam, and `38a2b95` records it in the architect's status.
- Starting documents re-read at HEAD: `docs/design/game-design.md` unchanged (`b286934`, sha256
  `136431fc...df1`); `ai-to-ai-loop-spec.md`, `roles/reviewer.md` and `implementation.md` unchanged
  since `745b5b1`; `implementation.md` §7b still records the operator's task-file grant.

## The two operator-ordered criterion changes, judged

**A3 (`5019f6c`, last round): a clarification, not a loosening.** `src/core/ownership.mjs` refuses
water in `claim` (line 44) and `setStart` (line 70), and `src/core/` is out of scope, so "water that
nation holds" could never be met; the clarified wording ties sea icons to water adjacent to that
nation's own tiles, which is computable from the map and the ownership, and it is narrower than the
old words in the one respect that matters.

**A2 (`0fbc165`, this round): a clarification, not a loosening.** A2 asked for a label for every
nation, anchored on a tile that nation owns, inside its own territory, at a zoomed-in camera. A
camera that leaves a nation no tile on screen makes those requirements mutually unsatisfiable - the
anchor has to be a tile the nation owns, and there is none. The new wording resolves the conflict in
the direction A4 already takes for icons, adds a requirement the old words lacked (the label must
also lie inside the visible rectangle), and names the third camera so the test can be written and
falsified. It removes no label for any nation that has anything on screen. I accept it.

## The `orchestrator:` commit, verified

`a1b48c0` is the only protected-path commit on main this round that is not a loop-state commit.
Checked as the operator path requires:

- **Diff:** one file, `loop/tasks/T-004-map-overlays/task.md`, and one bullet changed - the
  out-of-scope bullet, wrapped onto four lines. Nothing else in the file moves.
- **Stated order against the diff:** the commit says the owner allowed the minimal composition
  touch - `drawScreen` taking an optional overlay fragment drawn inside the map's own `<svg>`, and
  `demoScreen` building that fragment, with no panel, layout, palette or drawing rule change. That
  is exactly what the diff adds, and it matches the order as it was put to me.
- **The rule as written against what the order meant:** the new bullet allows that one seam and
  keeps everything else forbidden, and it explicitly forbids a second composition path. It says
  what the order meant.
- **The plan against the amended rule:** the plan quotes the amended bullet and I compared the
  quote with the file at `38a2b95` - character for character the same, whitespace aside. Its
  approach adds one optional argument to `drawScreen`, builds the fragment in `demoScreen`, and
  changes no panel, layout, palette or drawing rule. It stays inside the seam.

One note on sequencing, recorded because it matters to the record rather than to the verdict: the
plan was submitted at `34a50c8` before the amendment landed at `a1b48c0`, so at submission the
bullet it quoted did not yet exist. It exists now and matches, which is why O-1 is closed rather
than carried.

## What I checked, beyond the objections

- **The plan's measured numbers, recomputed by me** from `demoWorld(DEMO)` with `src/core` alone:
  each nation owns 40 tiles; the coastal partition gives p1 3 and p2 7 water tiles, exactly the
  numbers D-004 states; at one sea icon per three that is 1 and 2 icons. The border set comes to
  256 segments under D-001's definition (90 internal edges, 166 outer), which reproduces the plan's
  "256 segments" once each shared edge is counted once. The numbers in the plan are real.
- **The demo cannot exercise the partition** - no water tile in it touches two nations' coasts - so
  the partition test needs a constructed map; that is O-5.
- **A1's two cases** are now separate tests, one for owned-meets-neutral and one for the map's rim,
  each on a map built for it. That is the right shape: a single combined test would pass if either
  half were broken.
- **A4's asymmetry** (icons culled, borders clipped by the `<svg>`) is stated in D-005 with its
  reason, and A4 speaks only of icons, so the reading is sound.
- **A5** holds by construction: every mark is a `<line>`, `<path>`, `<circle>` or `<text>`, no
  image, no `data:`, no font, nothing from the mockup; D-008's disc is a `<circle>` of our own.
- **D-006's duplicated glyphs** (the three unit marks redefined rather than imported from
  `src/ui/draw.mjs`): accepted as reasoned. `src/render/` importing from `src/ui/` would invert the
  layering, the two copies are three short paths each, and the decision names the shared-module
  task as the alternative rather than pretending there is no duplication.

## Findings

**O-1 - CLOSED. The plan changes T-003's HUD modules and said it did not.** Resolved by the
operator's amendment `a1b48c0` and by revision 2's corrected "Not doing" bullet. Verified against
the files, not the response: the amended bullet allows exactly the seam the plan uses, the plan
quotes it verbatim, and its approach adds one optional argument and nothing else.

**O-2 - CLOSED. A2's "every nation" at a zoomed-in camera.** Resolved by `0fbc165` (judged a
clarification above) and by revision 2, which implements the culled reading in D-002 and names the
third camera so that at least one nation has no visible tile.

**O-3 - CLOSED. A shared coastal water tile had no stated owner.** D-004 now partitions the water:
the tile goes to the nation with the most owned neighbours, ties to the lower player id, one mark
per hex, and a test asserts the partition. That is the option I proposed.

**O-4 (minor, OPEN) - the label test's title promises the name and its assertions do not check it.**
"A2: a label carries the swatch, the name and the value the leaderboard shows" asserts the value
against `buildSnapshot(...).nations` and the swatch against `playerColor`. The name is not asserted
anywhere, although A2 requires the label to carry "its name" and D-007 pins it to `nationName` in
`src/ui/snapshot.mjs`. A label that printed the raw player id, or a name from a second table, would
pass every test in the plan. Fix in `objections/O-4-the-label-name-is-not-asserted.md`.

**O-5 (minor, OPEN) - the partition test cannot fail on the demo map.** I measured the demo: no
water tile in it has owned neighbours from two nations, so a test that asserts the partition over
the demo passes under a per-nation implementation that would put two sea icons on one hex the
moment the map had a shared coast. The plan's test does not say which map it runs on. Fix in
`objections/O-5-the-partition-test-needs-a-fixture.md`.

## Notes, not objections

- D-008's disc is a change to how the overlay looks that came out of the architect rendering its own
  plan, which is the behaviour I want from this side of the loop. I will look at the rendered page
  in the code round and judge contrast on the pixels rather than on the decision's word.
- D-001 draws a border wherever owned land meets unowned land. The plan now states it, tests it as
  its own case, and calls it intended; the owner will see a rim around his territory against
  neutral ground, and that should be what he wants.
- The demo's density at the new ratios: 5 land, 1-2 sea and 3 air icons per nation. That is a map
  worth rendering and looking at before the code round is submitted, and the plan says it will.

## Evidence

- Gate: 104 tests, 104 pass, 0 fail at `38a2b95`, in `.worktrees/reviewer`.
- My own recomputation of the plan's numbers: a script over `demoWorld(DEMO)` using `src/core` and
  `src/ui/snapshot.mjs` only - 40 owned tiles each, coastal partition p1 3 / p2 7, zero water tiles
  shared between nations, 90 internal and 166 outer edges (256 unique segments).
- The amended bullet and the plan's quote, compared at `38a2b95`: identical whitespace aside.
- `src/core/ownership.mjs` `claim` line 44 and `setStart` line 70, for the A3 judgement.
- `acceptance.md` A2 with its 2026-12-07 Clarifications entry; `0fbc165`'s diff, one criterion and
  one clarification entry.

Acceptance: nothing ticked.
