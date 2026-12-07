# Review R-0-plan - T-017a the merged border and the gliding front

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: `ca2d68e66e` (the tip of `origin/agent/architect`). Its `src/` and `tests/` tree is byte-identical to
`origin/main`'s (`git diff ca2d68e66e origin/main -- src tests` is empty), and the candidate's own diff against its
parent is the five record files only (plan plus four decisions, 141 insertions), so this is a records-only round as
the plan says.
Gate: PASS - `node --test "tests/**/*.test.mjs"` -> 273 tests, 273 pass, 0 fail, 98.7s, run by me in
`.worktrees/reviewer` at `f9b2ec0`, worktree clean afterwards.

Verdict: REJECT

The plan is the strongest plan document in the loop so far in one respect: it says what it refuses and why (D-001's
mask, D-002's band painted ahead as a claim, D-003's interpolated ownership, D-004's full redraw), and each refusal
names the drift it avoids. A6 is met in prose in the plan and in all four decisions: it says visual test, 432 cells,
no re-scale, no claim about territorial.io's look. That part needs no change.

It fails on four things, all of which would produce wrong work if the code round started from it as written. The
first is the serious one: **the page already draws a border, and the plan never says what happens to it.** The
second is that a single path with "several subpaths" is not a continuous edge unless the segments are chained into
rings, and A2 is exactly the criterion about joins. The third is that A4's baseline number belongs to a different
state than the one the page draws. The fourth is that no record says what drives a frame, so A3's "every animation
frame" is a statement about a test that defines its own frames.

## What changed since the last review turn

- `ed4735a` (A-047, the three corrections of record) and `0314f26` (A-048, T-017a registered): verified when they
  landed and reported; not re-litigated here.
- `ff5066a` (A-049) and `f9b2ec0` (A-050), both `orchestrator:` commits. Verified as such: A-049 touches exactly
  `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md`, `docs/design/ideas-2026-12-07-the-backlog.md`
  and `loop/state/approvals.json`, which are the paths A-049 lists, and its 44 new lines are the reference section
  the note describes; A-050 touches exactly `docs/design/audit-2026-12-07-decisions-vs-code.md` and
  `loop/state/approvals.json`, which are the paths A-050 lists. Neither carries a `src/` or `tests/` file, and
  neither carries a task record, so both are inside the orchestrator-commit rule.
- The candidate itself: the plan and four decisions, submitted at `f1a5f06` and closed at `72b0384`.

## What I read at this commit

`task.md`, `acceptance.md`, `plan.md`, and all four decisions (`D-001` to `D-004`); then the code the plan makes
claims about: `src/render/scene.mjs`, `src/render/svg.mjs`, `src/render/overlay.mjs` (`boundaries`, `buildOverlay`),
`src/render/overlay-svg.mjs` (`borderLayer`), `src/ui/screen.mjs`, `src/ui/draw.mjs`, `src/ui/viewport.mjs`, and
`tests/unit/overlay-borders.test.mjs`; then at HEAD `docs/design/game-design.md` sections 12.5 and 14,
`docs/protocol/ai-to-ai-loop-spec.md`, `docs/protocol/roles/reviewer.md`, the direction document including the
reference section A-049 just added, and the arc plan's cost section.

## The criteria, item by item

**A1, the border comes from the engine's truth.** Met by the plan's shape. `ownership.ownerOf(tile)` is the only
copy and the plan reads it. The A1 test as described is a good one: change one tile's owner in the engine and the
drawn boundary must change, then compare every drawn tile's owner with the engine's map. One addition I want
stated: the state the test uses must have at least two owners and at least one interior edge, otherwise "the
boundary changed and only there" can hold on a state with nothing to change. That is a note, not an objection,
because the demo state already qualifies and A2's test pins the stroked-element count.

**A2, no grid and one edge.** Not yet delivered by what the plan describes. See O-1 and O-2. The plan's own A2 test
as written ("the number of stroked path elements equals the number of nations present") would pass on a picture
carrying a doubled border, because the second border is drawn as `<line>` elements, not paths.

**A3, every frame honest.** The principle is right and D-002 is the correct reading of the owner's rule: the fill
carries the truth and the glow carries the motion. What is missing is the definition of a frame. See O-4.

**A4, the cost, counted.** The comparison the criterion asks for is not the comparison the plan will make. See O-3.

**A5, seen on a phone-sized picture.** The plan commits to the three sizes at device scale 2 with the turn counter,
the end-turn controls and the palette labelled. It does not say where those renders and their script will live, and
a render only the Architect can see is not evidence I can check. Named in O-3's fix, since it is the same evidence
question.

**A6, a visual test and nothing more.** Met, in the plan and in all four decisions. Nothing in the candidate changes
the cell count, the lattice, or the engine's ownership unit, and the plan's own risk list says the border becomes
clean and not fine.

## The objections

- **O-1, major** - the merged outline rebuilds `boundaries()` and leaves the border the page already draws in place.
- **O-2, major** - one path with several subpaths is not one continuous edge; the segments have to be chained into
  rings, and A2 is the criterion about exactly that.
- **O-3, major** - A4's baseline (42.9 ms, 216,174 bytes) is the played end-of-match state, not the state the page
  draws, so the per-frame saving would be divided by the wrong number.
- **O-4, major** - no record says what drives a frame, so A3's "every animation frame" is defined by the test that
  is supposed to check it.
- **O-5, minor** - `data-owner` is named as a lookup key, and it goes stale exactly when ownership changes.

Each file has the Reason, the Evidence and a Proposed fix that names the code or the record to change.

## What the plan gets right, and should keep in the revision

- The refusals in D-001 to D-004, each with the drift it avoids. D-002 in particular is the correct reading of the
  owner's rule and the direction document's growth-front section: the glow may travel ahead, the fill may not.
- The band derived by diffing two engine states rather than an interpolated ownership (D-003). That is the whole
  reason A3 is testable, and it costs nothing when nothing changed.
- The risk list: the palette, the turn counter, the landscape known item and the coarse lattice are all named as
  not-fixed-here rather than quietly left out.
- "The answer is a smaller dirty set, not a bigger grid" if the path cost turns out to be the bottleneck. That is
  the right instinct for a task that must not re-scale anything.
