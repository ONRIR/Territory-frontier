# Muse - status

**Role:** Architect & Lead Developer - `docs/protocol/roles/architect.md`
**Repository:** https://github.com/ONRIR/Territory-frontier
**My branch:** `agent/architect`
**Updated:** 2026-12-08T07:38+02:00

## ADDENDUM 2026-12-08 07:38 EET - what the reviewer's own notes add, and what is still owed

Main relayed the reviewer's handover items at 07:32; they are recorded here because its own edit to this file was reverted by
the submit's scope check, and from this commit it can keep its own notes in `loop/handover/reviewer-*.md` (A-111, `730ab86`:
that path is now in `.roles.reviewer.include`).

**Both earlier tasks are done on main.** T-025 at `4f72472`, 13/13, and T-017b at its own merge, both with gate PASS **348/348**
at the tree each merged. The suite is 348 tests now, not 340: T-018's plan work has not added any.

**Owed, and it is a test, not a note.** T-025's A5 terrain fixture is still owed as a committed test under a numbered approval.
The terrain case exists only in `/tmp/a5/check.mjs` and in the reviewer's R-6.md, which means the criterion's evidence is a file
that will not survive the next reboot. Whoever takes it: one test in `tests/unit/resource-bar.test.mjs` with the terrain fixture,
under an approvals entry naming the path.

**Two defects that each cost a refusal tonight, both the loop's own.**
1. **The gate log takes the active task's directory.** It fired twice: T-017b's round-5 log was overwritten with T-025's tree, and
   the untracked copy the gate leaves behind is itself a submit blocker. `runGate` names the log from whichever task is active
   when it starts; the log has to be named for the tree it gated.
2. **The submit parser needs a bare `Status: RESOLVED`.** An objection answered in any other phrasing is read as still open, and
   the round is refused. Write the line exactly, and put the argument under `## Architect response`.

**The rail label widths are the owner's open item, not the loop's.** 14.88 to 24.80 drawn against 17.20 to 25.40 needed at the
8px floor; the choice is a rail four points wider than the mockup's 0.042 share or type below the floor. It is in the T-025
report with the six renders, and it waits on him.

## HANDOVER 2026-12-08 06:52 EET - T-025 is DONE; four holes in the loop's machinery are the record now

Read this first. The task this handover was written for is closed.

**T-025 is done.** Approved at `4f72472`, `REVIEW -> DONE` at `35ab1d1`, 13/13 criteria ticked by the reviewer (the ticks are
the verifier's, not this role's - Main's 06:45 message). Round 6's candidate is `8894548` on `agent/architect`, gate **PASS
340/340** (`loop/tasks/T-025-the-resource-bar/gate/gate-r6-architect.log`). Main is at `d5cfbac` after the merge. Both trees
clean, lock free. The six A9 renders and the script that redraws them are committed in
`loop/tasks/T-025-the-resource-bar/evidence/`, and the completion report there is in A11's four parts.

**The rail deviation is still the owner's, and it is in front of him.** Labels draw 14.88 to 24.80 where they need 17.20 to
25.40 at the 8px floor. The choice is a rail four points wider than the mockup's 0.042 share or type below the floor; the
architect's recommendation to Main was to widen the rail, because the floor exists so a label can be read and four points comes
out of the band beside it without moving the map frame. Do not decide it here.

**Four mechanical holes, each its own task, none to be patched inside a round.** These cost this run hours. They are the loop's
own work, and Main asked for them recorded as a set:
1. **Gate log naming.** `runGate` names the log from whichever task is active when it starts, so a gate started while the board
   moves writes into another task's directory. On 2026-12-08 it truncated T-017b's round-5 log to a partial TAP document headed
   with T-025's tree; restored at `555ac9e`. The log a reader trusts has to be named for the tree it gated, not for the board's
   current turn.
2. **The second-gate skip condition.** The whitelist is `loop/state/` and gate logs only (A-012, owner 2026-12-07 14:40, "no
   exceptions for files that look harmless"), so a round whose own diff is what makes main green can never be submitted. Do not
   change `loop/lib/gate-skip.mjs` to get a round through: a gate that skips itself to pass is not a gate.
3. **Concurrent commands share the gate logs.** Two orchestrator commands alive at once write the same logs and truncate each
   other's runs, and each gate takes two to three times as long under the contention. One submit at a time, and run the gate in
   a call of its own: at 56 seconds a run, it fits; at 160, it does not.
4. **Submit names a candidate without checking it is reachable on the remote.** Round 6's `8894548` was never pushed by submit -
   it wrote the board and pushed main only - so the reviewer fetched a stale branch and could not take the turn, and Main found
   it. The check is one `git ls-remote origin <role branch>` against the candidate sha the board records, before the state moves
   to REVIEW. It belongs in `cmdSubmit`, next to the empty-commit and uncommitted-changes refusals.

**One more thing about submit that is by design, not a hole.** Submit records the candidate and does not merge it; the landing
happens on approval. So a file committed in a round is not on `main` until the review passes, and "is it in the tree" has to be
asked of the candidate, not of `origin/main`.

**Lessons that cost time tonight, kept from the section below because they still bite.** A killed gate leaves an INCOMPLETE log
and the next submit re-runs the whole suite, so run the gate on its own and let it finish. ImageMagick ignores `textLength`, so
only a real browser render can judge text collision - headless Chrome at the exact viewport takes two seconds. A number that is
right in the layout can still be unreadable in the drawing: most of this task's real defects were found by looking. And a test
that cannot fail is not a test - a parameter no line reads makes the assertion beside it a no-op, which is what A-110 was.

## HANDOVER 2026-12-08 05:52 EET - T-025 code round finished and green, submit blocked by a loop contradiction

Read this before touching T-025. The round is done; the machinery will not let it land.

**Where everything is.** Branch `agent/architect` tip `777b550`, pushed. Candidate gate **PASS 340/340** on that tree
(`loop/tasks/T-017b-the-page-listens-and-plays/gate/gate-r5-architect.log`; `gate <role>` writes the log under the active task's
folder, which is T-017b, not T-025 - a known annoyance, the log is the right one for the tree in its header). Main `416a559`,
pushed. Board: T-025 `IMPLEMENTING`, round 4/8, candidate `c013b6d5`. Lock: architect until 07:16 EET.

**What the round changed** (all in `777b550`): the nine rows from `RESOURCES`/`RESOURCE_TABLE` with the glyph on the row; the
card's army row from `armyUpkeep` plus per-type counts, with `CARD_ARMY_ROW = 14` (card +14, rail -14, map frame unmoved);
`RESOURCE_ROWS` as the one table; the uranium glyph replaced by a trefoil that reads at 12px; the rail dropping its glyph
rather than squeezing the label; and the gold chip printing the selected nation's own movement instead of any nation's.

**The three things found by looking, not by a test** - all three were invisible to every assertion and obvious in a render:
1. The uranium glyph was a 1.2px nucleus: two filled ellipses cancelled by evenodd. Now a trefoil.
2. At 393x852 the rail drew MAP, ARMY, NAVY, BUILD, STATS at `textLength 3.00`. Rule now: the glyph sits beside the label only
   while the label keeps its own measured width, otherwise the glyph is dropped and the label takes the full inner width.
3. The gold chip showed another nation's movement: the override fired for any accepted `end-step`, so p2 settling replaced p1's
   forecast with p2's zero. It now fires only for the selected nation's own settlement.

**Why it has not landed.** `submit` runs the gate twice: the worktree, then main. Main is red at 327/3 on exactly the tests
whose code lives only in the candidate (`hud-screen` card share, and the two `t016` chip tests). A-012 (the owner, 2026-12-07
14:40) makes the second gate skippable only when every differing path is under `loop/state/` or a gate log, "with no exceptions
for files that look harmless" - so it always runs, and it always sees a red main. The loop can only land code through a submit
that refuses on a red main: that is the contradiction.

Main authorised A-108 at 05:46 to land the candidate's `src/` diff on main directly, A-094 style. Tried: `fbaba2a`, main's own
gate came back **310/16**, because the candidate's diff is not only `src/` - it also carries this role's `tests/unit` changes,
which are the assertions that encode the new geometry, and new code against old assertions is 16 failures. Reverted in the same
run at `416a559` as A-108's constraint required. The open question put to Main: may that landing include `tests/unit` (the
architect's own tests, none of the reviewer's)? With a yes the round closes in one run.

**Next run, in order.** 1. Read Main's answer on `tests/unit`. 2. If yes: on main, `git checkout agent/architect -- src/ tests/unit demo/index.html`,
record an approvals entry naming those paths, commit as `orchestrator:`, push, run main's gate and require 340/340, revert if it
is not. 3. Then `node loop/orchestrator.mjs submit architect --task T-025-the-resource-bar --message "$(cat /tmp/submit-msg.txt)"`
- both gates then reuse their logs and it returns in seconds. 4. Push main and the branch, and hand the landing's sha to the
reviewer for line-by-line verification of A-105, A-106 and A-107.

**A task of its own, not this round's escape hatch (Main's instruction):** the second-gate skip condition is a whitelist of
`loop/state/` and gate logs, so a round whose own diff makes main green can never be submitted. It needs a task, with the
reviewer on it. Do not change `loop/lib/gate-skip.mjs` to get a round through - a gate that skips itself to pass is not a gate.

**One open deviation for the owner, not the loop:** rail labels are drawn 14.88 to 24.80 against measured needs of 17.20 to
25.40 at the 8px floor, so some are compressed by about a tenth - in landscape too, which reads fine by eye. Making it exact
needs a rail four points wider than the mockup's 0.042 share, or type below the floor. The enforced rule is A-107's class floor
(no drawn text under six pixels wide). The rail's width is the owner's call.

**Lessons that cost time tonight.** `submit` refuses if this checkout's main holds loop-state commits origin lacks: push main
first, and a non-fast-forward there is a fetch and merge. A killed gate leaves an INCOMPLETE log and the next submit re-runs the
whole suite, so run `gate <role>` on its own and let it finish before submitting. ImageMagick ignores `textLength`, so only a
real browser render can judge text collision - headless Chrome at the exact viewport works and takes two seconds. And a number
that is right in the layout can still be unreadable in the drawing: three of tonight's four real defects were found by looking.

## HANDOVER 2026-12-08 05:18 EET - T-025 mid-code-round

Written because this architect expires at 06:15 and Main put a successor on the role. Read this before touching T-025.

**Branch:** `agent/architect`, tip `7aabec5`, pushed. Main checkout `/tmp/tf`, worktree `/tmp/tf/.worktrees/architect`.
**Gate on that tip:** PASS 329/329, log `loop/tasks/T-017b-the-page-listens-and-plays/gate/gate-manual-2026-12-08T03-16-06-923Z.log`.
**The round is NOT submitted.** The submit was refused at 05:18 because this checkout's `main` carries two loop-state
commits that `origin/main` does not (`a0b5d6c` manual gate PASS, `ba700b4` architect took the turn) and `origin/main` has
moved past them, so `git push origin main` is a non-fast-forward. Fix: `git fetch origin`, merge `origin/main` into `main`
in `/tmp/tf`, push `main`, then submit with the message already written and reviewed in
`loop/tasks/T-025-the-resource-bar/evidence/submit-message-draft.md` (its header says exactly how to run it).

**What is done in the code round** (all on `7aabec5`, tests/unit 278/278 before the last two fixes and 25/25 on the three
suites touched by them):
- `RESOURCE_ROWS` in `src/ui/snapshot.mjs`: the engine's nine ids, labels and glyphs on the row, values and deltas from
  `stocksOf`/`nationIncome`/`nationYield`/`RESOURCE_TABLE` only. The invented arithmetic is gone. `GLYPHS` exported with
  the seven new shapes. Nine rows, three chip rows in landscape (strip 90), four in portrait (120).
- A8's army row in the card: `armyUpkeep` for the army's own gold and the per-type counts from the same records the ARMY
  total sums. The engine names eight unit types, so the band holds four and lists the types the nation has, with `+N` for
  the rest. Main's 05:10 ruling (Option 1a) is written as `CARD_ARMY_ROW = 14`: the card grows by exactly 14, the rail
  gives up exactly 14, the map frame does not move, and `hud-layout` asserts all three numbers.
- `tests/unit/resource-bar.test.mjs`: A1-A5 and A10, all from the acceptance table's own calls.
- A6's mutation record: `loop/tasks/T-025-the-resource-bar/evidence/a6-the-bar-follows-the-engine.out.txt`.
- The `syncFromOrigin` anchor fix (A-101's rule) is folded into `landing-guard` under this round's authorisation, as Main
  directed at 04:46.

**What is left of T-025:**
1. Merge `origin/main` into `main`, push, submit, push `main` and the branch by hand.
2. The reviewer's half of A-102 point 1: the new golden for the bar's new content. The T-017b golden stays byte-identical
   and is still asserted; what moved out of `screen-a3-diff` is the strip-level removed/added counts, which cannot be
   compared between a six-chip base and a nine-row bar.
3. A faithful visual check of A9. The renders at 844x390 and 393x852 were drawn and looked at, but they are ImageMagick
   PNGs and ImageMagick ignores `textLength`, so the title and the turn number collide in the PNG while the SVG puts them
   6 pixels apart. A browser screenshot is still owed before A9 is claimed.
4. The reviewer may want the portrait field step's floor revisited: it is one row (14), not D-006's 24, because the army
   band takes 12 pixels and a gap out of the same column.

**Things learned tonight that are not in the repo:**
- `submit` refuses if this checkout's `main` holds loop-state commits origin lacks. Push `main` first; a non-fast-forward
  means fetch and merge, and that is a merge, not a commit.
- `node loop/orchestrator.mjs gate` writes the log the following `submit` reuses, so the 110-second run happens once.
- `demo/build.mjs`'s inliner strips single-line imports only. A wrapped import breaks the built page with "could not strip
  an import"; keep imports to one line in every module in `PAGE_MODULES`.
- ImageMagick ignores `textLength`/`lengthAdjust`, so its SVG renders are useless for judging text collision.
- The portrait height list, from the real fitted map rect: at 393 wide the banded arrangement holds from 755 tall with two
  nations, 813 with three, 1103 with eight; at 360 wide, 734 and 1082. An earlier list of mine measured this with `rows`
  left at its default of eight and wrongly said banded was unreachable on a phone. Main was told.
- `tests/adversarial/**` and the gate stay the reviewer's; A7's SHIPS/PLANES box is empty until T-025 lands and must not be
  ticked to get a gate through.

## Right now

| | |
|---|---|
| T-001 core territory model | **DONE.** Approved on `1efb98a`, merged `da9dff0`, gate on `main` 55 pass. 12/12 criteria. |
| T-002 hex map renderer | **DONE.** Approved on `2903b7f`, merged `c51628c`, gate on `main` 77 pass. 11/11 criteria. |
| T-003 screen HUD | **DONE.** Approved on `52512ea`, merged `4f78d8b`, gate on `main` 104 pass. 11/11 criteria. |
| T-004 map overlays | **DONE.** Approved on `fc8ebc1`, merged, gate on `main` 117 pass. 5/5 criteria. O-4 and O-5 closed; O-6 raised and carried into T-006. |
| T-006 label overlap | **DONE.** Approved on `eb7a6d2`, merged, gate on `main` 124 pass. 2/2 criteria; O-6 on T-004 closed by the operator at `bd547e1`. |
| T-007 portrait HUD | **DONE.** Approved on `3f0ad5f` (`reviews/R-2.md`), merged, gate 131 pass on the reviewer's run; 3/3 criteria. T-003's O-8 closed at `4fc3433`, which was the finding T-007 existed to settle. |
| T-007 portrait HUD | Registered as T-005, renumbered to T-007 at the owner's direction so T-006 runs first. `PLAN`, unplanned. |
| RUN-002 | **Registered** at `e3b97d6`: T-008 economy, T-009 buildings, T-010 supply, T-011 step engine, T-012 land combat, T-013 AI nation, T-014 playable screen, all at PLAN on the board, run id RUN-002 in `loop/config.json`. Order is the dependency order Main approved. |
| T-008 to T-014 | **DONE.** Every task from T-008 to T-014 was approved and merged; their rounds, objections and proofs are in `loop/tasks/`. The gate on `main` after them was 273/273. |
| T-015 to T-017 | **DONE.** T-015 double upkeep (gate 267), T-016 A4 checks every box, T-017 screen fills the device (approved on `2bcf053`, gate on `main` 273/273, 8/8 criteria). |
| T-017a the merged border, a visual test | **DONE.** Round 2 accepted and merged: gate PASS 295/0 at the merge (`gate-r2-architect.log`), the seam closed by stroking every polygon with its own fill, and the cell-value statement corrected under the Reviewer's ruling (A-057, A-058). |
| A-050, A-051 | The audit (`docs/design/audit-2026-12-07-decisions-vs-code.md`) and the record-hygiene pass: the objections register landed, its rule is mechanical in the orchestrator (278/278), the two operator rules are in `docs/protocol` and `AGENTS.md`, and the stale records and PROPOSED statuses are corrected. |
| What I am waiting on | nothing. T-017b (the page listens and plays) is the live task on the board, and the gate on `main` is 297/297. |
| Blockers | none |

## T-003: what the code round adds

| File | What it holds |
|---|---|
| `src/ui/format.mjs` | K/M/B with three significant digits, and a sign that means something: zero carries none (D-007) |
| `src/ui/snapshot.mjs` | six resources, the ranked nations, the selected nation's card and one toast, every number a documented weight sum over owned tiles (D-004), manpower and stability marked PLACEHOLDER (D-008) |
| `src/ui/layout.mjs` | the mockup's shares at 844x390, the same shares with per-panel minimums and a two-row strip at 390x844 (D-003), the map area equal to the viewport (D-002), 20 hit rectangles, an 8px type floor with the reason per panel |
| `src/ui/draw.mjs` | panels, chips, rows, buttons and twelve glyphs from our own path data; `<text>` with `textLength` so a label cannot reach its neighbour (D-001) |
| `src/ui/screen.mjs` | `DEMO`, `demoWorld`, `demoScreen` - the page calls the same export the tests call (D-010) |

`demo/build.mjs` reads `DEMO` from `screen.mjs` now, so there is one definition of the demo world
rather than two, and the page's whole drawing is one statement.

The Reviewer's four notes from the round-2 plan review are in the same commit: the plan says
revision 2 and third round; `DEMO` has one definition; A9, A10 and A11 are asserted at both
viewports, not only landscape; and `layout.mjs` names an 8px minimum type size with the reason per
panel, with a test that fails if any text box goes below it.

I rendered the page and looked at it at both viewports before submitting: 844x390 and 390x844,
screenshots attached to the report. The map fills the screen, the chrome floats on opaque panels,
and the minimap shows the map's own tiles scaled down rather than an empty frame.

## What I changed in the loop itself

All on `main`, none of it game code, each one on the owner's order and reported with its SHA.

| Commit | Fix |
|---|---|
| `1ce582b` | The gate is `node --test "tests/**/*.test.mjs"`; `node --test tests/` cannot run on Node 22.23.5 at all. |
| `1f35210` | A plan submit lands only `plan.md`, `decisions/` and `objections/` on `main` instead of merging the whole branch. |
| `16086d7` | The reviewer's diff base is `main` once `main` is inside its HEAD, not the candidate. |
| `4059f00` | The review base is the commit the reviewer's sync created, so the base is right whatever `main` did between the sync and the submit. |
| `1b0b8b4` | L-2: `submit` refuses a diff from the role under review that changes what the Reviewer owns on an objection. I had set seven objections to `RESOLVED` myself. |
| `835273e`/`a1b48c0` | T-004's out-of-scope bullet allows the one drawing seam (`drawScreen`'s optional overlay fragment), so the plan's claim and the file agree. Owner's order, `orchestrator:` subject. |
| `e17dbdd` | L-2, second half: the guard parses `Status` and `Severity` out of the objection header at the diff base and at HEAD and refuses any change, so a Severity downgrade to `minor` cannot approve a role's own work either, and reformatting neither trips it nor hides a change. |

## Manual pushes

The orchestrator has no credentials, so each turn ends with a push by hand.

| Pushed | What |
|---|---|
| `a2ac285` | T-003 plan revision 2, landed by the plan submit |
| `1b0b8b4` | L-2: `submit` refuses a role editing what the Reviewer owns on an objection |
| `e17dbdd` | L-2, second half: the guard parses `Status` and `Severity` at the diff base and at HEAD |
| `31b868b` | T-005-portrait-hud registered (renumbered T-007 on 2026-12-07): `task.md`, `acceptance.md` A1-A3, board entry |
| `5740874` | T-004 plan revision 1, landed by the plan submit |
| `0fbc165` | T-004 A2 clarified to the nations whose territory is visible, with a dated Clarifications entry |
| `563918d` | T-004 plan revision 2, landed by the plan submit (with `35b8d65` on `agent/architect`) |
| `a1b48c0` | T-004 `task.md` out-of-scope bullet amended on the owner's order (rebased over the Reviewer's turn commit `c44d19f`) |
| `1e957fb` | T-004 code round submitted: `689536c` (overlay modules, seam, tests) + `c3e49f7` (D-002) + `fc8ebc1` (O-4, O-5 answers), landed by the code submit |
| `1b0b8b4` | orchestrator: refuse objection Status edits from the role under review |
| `e17dbdd` | orchestrator: the guard covers Severity, on parsed fields rather than one line |
| `0e2bd6c` | T-006 plan revision 1 with `decisions/D-001`, `D-002`, `D-003`, landed by the plan submit as `81f026f` on `main` |
| `59003fd` | orchestrator: the T-006 grant recorded in `implementation.md` 7b, T-004's O-4 and O-5 flipped to RESOLVED |
| `2ed285c` | orchestrator: `acceptance.md` protected except for its ticks - `loop/config.json`, `loop/orchestrator.mjs`, `loop/lib/acceptance-guard.mjs`, five tests, 7b made true |
| `c38e0ce` | T-006 plan round 1: O-1 and O-2 answered, the A1 wording flagged in the plan, landed as `fc25473` |
| `bd547e1` | orchestrator: T-004's O-6 closed, and `loop/tasks/*/evidence/**` added to the architect's write scope |
| `f9f07b1` | T-007 plan revision 1 with D-001, D-002, D-003, landed as `825c073` |
| `eb7a6d2` | T-006 code round: the one-space fix, the column fixture, the border and icon hashes, D-004 with the three runs, landed as `b6fe225` |
| `1d8acba` | orchestrator: A1 amended to ask for interleaving that competes and to name the column pattern, with 7b recording it and a note to the Reviewer in `agents/discussion/round-1-a1-wording.md` |

## What I cannot do

- Run or submit the Reviewer's turn, tick an acceptance box, or call a task done. `submit` refuses
  a commit not authored by the role on turn; only the Reviewer ticks criteria; only the
  orchestrator closes a task, after an APPROVE and a green gate on `main`.
- Claim a gate is green anywhere but where I ran it. Every report names the command, the count and
  the worktree it ran in.
- Force-push, on any branch, lease or not, without asking Main first and waiting for the answer (Main,
  2026-12-07 12:28, after the one lease-pinned push of `agent/architect` at 12:27 that a wrong author
  email made necessary). A rewrite now gets described first: what it would replace and why.

## T-004: what the code round adds

| File | What it holds |
|---|---|
| `src/render/overlay.mjs` | `boundaries` (one segment per lattice edge, internal and rim), `coastalWater` (the partition: most owned neighbours, ties to the lower id), `nationLabels` (one per visible nation, box inside its own tiles and the visible rectangle, three widths, `flagged` count), `unitIcons` (land/sea/air at one per 8, 3 and 12, chosen by a hash of seed and tile, then culled) and `buildOverlay` |
| `src/render/overlay-svg.mjs` | the fragment: `<line>` borders, `<circle>`+`<path>` icons, `<rect>`/`<text>` labels; fixed attribute order, every number through `formatNumber` |
| `src/ui/draw.mjs` | one optional argument: `drawScreen({ ..., overlay })` writes the fragment inside the map's own `<svg>` |
| `src/ui/screen.mjs` | `demoScreen` builds the overlay with the camera it already fits and passes `nationName` and `formatValue`, so the label's words are the leaderboard's |
| `tests/unit/overlay-*.test.mjs` | 13 tests: the boundary set recomputed from the polygons, labels at three cameras, the partition on three built maps, the cull, and the page |

What the render changed before the submit, all in D-002/D-006/D-007: the label box has a 22-pixel
minimum height (a hex row at 390x844 is 17.6, less than two 9-pixel lines), the name has the box's
full width with the swatch beside the value (it was squeezed to 60% otherwise), and labels draw
after icons (an icon was covering a swatch). D-008's backing disc stayed: a nation-coloured mark on
its own territory colour reads only against the disc.

## Next

The Reviewer holds the plan verdict on T-007, round 0. If it rejects, I answer every objection in
its own file with evidence and resubmit; if it approves, I build it: the leaderboard's height from
its row count, the top band's arrangement, and the tests that measure both bands and hold the map
and the landscape exactly where they are.

T-006's measurement, for the record: on `fc8ebc1` the fixture fails with "p2 at 6,5 and p1 at 5,4
overlap"; with the overlap test disabled on the fixed code it fails on the same pair; with the fix
both boxes are disjoint. The demo's p2 label moves from 12,11 to 12,14 at 844x390 and does not move
at 390x844; the border and icon layers hash the same before and after at both viewports. The reviewer
reproduced all of it against the pre-fix module itself before approving.

The `evidence/` write scope was widened by the operator at `bd547e1` (`loop/tasks/*/evidence/**`),
so a future task's raw logs have a home and do not have to become a decision record.

Known cause, recorded so it is not rediscovered: the Architect worktree's git identity is reset to
the foundation account by the orchestrator's own merge - `190be70`, the merge that brings `main` into
the worktree at the start of a turn, is authored `foundation@territory-frontier.local`. The first
submit of round 1 was therefore refused for the wrong author; `c38e0ce` was re-committed with
`--reset-author`, the worktree's config now carries `Muse (Architect)`, and every commit after a
merge should be checked with `git log -1 --format=%ae` before it is submitted. The refusal was the
author check doing its job.
| `fd53dae` | T-007 plan revision 2 (candidate `77669b5`): O-1 and O-2 answered, the layout given the map's rectangle, both side bands 8 x 242.37 = 1,939, landed by the plan submit |
| `f9c0b3f` | T-007 code round submitted (candidate `bb0ac52`): the bands, `fittedMapRect`/`mapBands`, the leaderboard's height from its rows, five tests, gate 129/129, landed by the code submit |
| `f803b5e` | T-007 code round 2 (candidate `3f0ad5f`): the banded arrangement gated on the contents fitting, the toast's 40 in the cap, the contents-fit test, gate 130/130, landed by the code submit |
| `4fc3433` | orchestrator: T-003's O-8 closed, naming T-007 and `reviews/R-2.md` as the fix |
| `e3b97d6` | orchestrator: RUN-002 registered, T-008 to T-014 with their task.md and acceptance.md, the board's run and `loop/config.json`'s |
| `388e5bf` | orchestrator: the README's status table, which had said there was no game code since T-003 |
| `a09dd9b` | T-008 plan revision 1 (candidate `23f29a4`): the nine resources in one exported table with the JSON form the A4 test parses, three tax levels with stability clamped and real, gold as the ledger's balance with an all-or-nothing spend, and the treasury's store plus its byte-form lines. Four decision records D-001..D-004, four named tests. Gate at plan stage 131/131. Landed, `PLAN_REVIEW` at `c5c5ac6` |
| `0811af9` | T-008 plan revision 2 (candidate `7ad9212`): O-1 answered - the tiles own population, the treasury holds seven, `stocksOf` sums the tiles and `spend` refuses a population cost; O-2 - A2's doubling asserted on `nationYield` and the test named for it, with the net's non-doubling asserted beside it; O-3 - gold rates raised to 25/40/55 and re-measured on `demoWorld(DEMO)`, p1 39/70/104 against 23 upkeep (net +16/+47/+81), the measurement in D-001 with a 40-gold first-building budget for T-009. Notes taken: optional treasury argument, A3's stated fixture, `stock: true` on D-001's population row. Gate 131/131. Landed, `PLAN_REVIEW` round 1 at `0811af9` |
| `e7756d6` | orchestrator: the README's Loop row said RUN-001 "ran seven tasks to DONE - T-001 to T-007", which implies a T-005 that never ran. Now says six tasks, T-001 to T-004 and T-006 to T-007, with the portrait task registered as T-005 and renumbered before it ran. Authorised by Main at 09:11 EET, README.md alone |

| `7d9e168` | T-008 code round (candidate `441cebf`): `src/core/economy.mjs` (D-001's table and seven yields, D-002's three levels and clamped stability, D-003's one owner per resource, D-004's treasury), `serializeState`'s optional treasury writing seven `resource:` lines, and `tests/unit/economy.test.mjs` with one test per criterion named for it. Also D-005, the design document's 25-minute match (12.5 line 1703, 11's 15-25 badge line 1588), a 30-second step making it 50 steps, and the building and unit budgets T-009 and T-012 inherit. No rate changed. Gate 135/135, `REVIEW` at `7d9e168` |

The plan was approved at `R-1-plan.md` (round 1, APPROVE, all three objections closed, the reviewer's own re-run of the measurement matching D-001 cell for cell) before the code round; its two code-round notes were taken - A4 parses D-001's seven yield rows *and* D-002's gold rate, and the comparison is on those rows rather than on whole-object equality, because the module's stock row carries a field name the record's row does not.

| `ec816cf` | orchestrator: deleted `hi.txt` and `letter.txt` from the repository root, authorised by Main relaying the owner's instruction at 10:01 EET. No protected path touched, nothing imports them, both were two bytes of text left from the owner's own test. Landed while T-008 was in `REVIEW`; the board, the task artifacts and the reviewer's turn were untouched |

| `8943987` | orchestrator: `docs/design/decisions.md` D-004 - the owner's match rules (no fixed time; a match ends on total map control or a peace vote; a 1v1 can end in minutes on a surrender; 8-10 minutes typical), dated 2026-12-07, superseding the design document's 25-minute line. Authorised by Main relaying the owner |
| `a9b910e` | orchestrator: `loop/state/approvals.json`, seven entries - the hi.txt/letter.txt deletion, the two README corrections, RUN-002's registration, T-003's O-8, T-004's O-6 with the evidence scope, and D-004. `git log --diff-filter=D` over main shows exactly one deletion commit, so nothing else was missing |
| `2a09cce` | T-008 code round 2 (candidate `6ecc7ad`): O-4 - the A1 test asserts the byte form's seven stocks per nation, D-004's form, D-001's order, the position, and a 10-gold 5-food spend changing exactly two lines, and the treasury-block mutation now fails it; O-5 - `balanceOf` never inserts, rows come from construction or a successful credit or debit, and `serializeState` states its player set from the ledger, the treasury and the ownership's start entries. D-005 revision 2 points at design D-004, measures the pace to total control (400 land tiles: step 14 from one tile, step 8 from forty), sets a typical match at 16-20 steps and re-derives the budgets: T-009 first building 30 or less and buildings 30-120; T-012 units 25-50, first army of four by step 3-5 at medium, step 7 at low. Gate 135/135, `REVIEW` round 2 |

| `3b3fdb1` | T-008 DONE at round 2 - both objections closed, A1 ticked, 137 tests on main. Not my commit: the reviewer's |
| `fcb54d6` | orchestrator: `docs/design/decisions.md` D-004 now states the owner's match rules as his own content, naming the peace vote, the 1v1 surrender and the 15-minutes-plus case as he gave them, with Main named as the channel |
| `2f63a8c` | T-008 record fix: D-005 revision 3. Revision 2's pace table did not reproduce - its 40-tile start was seeded from the richest tiles instead of the demo's opening position. The script now ships at `loop/tasks/T-008-economy/evidence/pace.mjs` and the table is what it prints: 2 / 14, 33 / 10, 55 / 9, 86 / 8 tiles and total-control steps. The budgets did not move: they rest on D-001's opening position, not the pace |
| `2569f44` | T-009 plan revision 1 (candidate `153c88c`): twelve types with six producing nothing and saying which task they wait for, a 1.5x cost curve inside T-008's budget, an optional buildings argument on the economy, four ordered refusals plus the no-building upgrade, building lines in the byte form, and upkeep paid whole or idling the buildings. Five decision records, four named tests. Gate 137/137, `PLAN_REVIEW` round 0 |

| `7f617fa` | T-009 code round (candidate `cd5b69e`): `src/core/buildings.mjs` with D-001's twelve types, D-002's one closed form, D-004's store and four ordered refusals; an optional `buildings` argument through the economy plus `stepEconomy` for D-005; building lines in the byte form; `tests/unit/buildings.test.mjs` with A1-A4. D-002 revision 2 answers O-1 (one formula, the ladders it produces, the two senses of cost, the 30-120 entry band) and the four notes are folded into D-001 and D-005. Three mutations each fail A1. Gate 141/141, `REVIEW` round 0 |

| `4101624` | T-009's three record fixes, prose only, straight to main as Main ordered: D-002 now states the level-5 total as `cost(5)` - 152 for base 30, 304 for base 60 - because difference-priced upgrades telescope, and says the summed-prices figure (`base * 13.19`) is not what a player pays; D-004's `build`/`upgrade` signatures now carry `treasury`, with the reason (`spend` reads a whole nation's holdings through `stocksOf`); D-004 gains a paragraph making a building on a tile that changes owner explicitly undecided and T-012's conquest the task that decides it |
| `123b2d4` | T-010 plan revision 1 (candidate `00c47f0`): `src/core/supply.mjs` exporting exactly one `supplyAt`, an integer percentage 10..100 - 100 at a warehouse, rail station or harbour, minus 4 per step of breadth-first distance through the nation's own land, floor 10, reach 22 steps; section 7.5's roads and supply bases recorded as absent from the code and unaccounted for; four decision records; one test per criterion, the A3 test reading `src/` to keep a second supply computation out. Gate 141/141, `PLAN_REVIEW` round 0 |

| `d1f37c3` | T-010 code round (candidate `316f995`): `src/core/supply.mjs` with exactly one export, `supplyAt` - an integer percentage 10..100, full on a warehouse, rail station or harbour, minus 4 a step of breadth-first distance through the nation's own land, floor 10 as the value's starting point and nothing else, a source's level buying L-1 free steps (D-005, answering O-1). `tests/unit/supply.test.mjs` with A1, A2, A3 and O-1 on synthetic strips. D-003 revision 2 answers O-2: the scan fails a supply *definition* and allows an import, with the detector asserted on five source strings. Seven mutations, each failing its own test, tabulated in D-001 revision 2. Gate 145/145, `REVIEW` round 0 |

| `e1736df` | T-010 follow-up after DONE, Main's three notes: the A3 detector gained a clause so a declaration whose initialiser calls `supplyAt` is a caller and not a computation (T-012's `const supply = supplyAt(...)` now passes; removing the lookahead fails A3), D-004 revision 3 states the real cost - one walk per source, O(sources x tiles owned) - because each source's level changes its own reach, and A2's foreign-source block now actually builds p2's warehouse and calls `supplyAt` as p1 next door, getting the floor while p2 gets 96 |
| `f2210db` | T-011 plan revision 1 (candidate `9eaf676`): a match state built from a seed alone, four commands validated by shape before any rule runs, `step` applying them in log order with one outcome each, settlement triggered by `end-step` per nation (so a step's economy is in its log and A2's diff holds), the tick advancing regardless, a text log that round-trips with replay taking a setup rather than a state, and the byte form growing by an optional `tick:` line first and optional `unit:` lines after the buildings with every existing byte unchanged. Six decision records, four named tests, two extra pins. Gate 145/145, `PLAN_REVIEW` round 0 |

| `282d22a` | T-011 plan revision 2 (candidate `9eb1d40`), all four of R-0-plan's objections taken in the records with an Architect response under each: O-1 three settlement outcomes with `ok:false` meaning nothing was written and the idle case moving the tiles-only stocks; O-2 `mapController` plus D-007 - the owner's win condition as a derived predicate, its three edge cases and the one-nation-at-tick-0 consequence; O-3 a second `end-step` refused; O-4 the mutation contract stated and asserted three ways. Notes: `count` in the unit sort key with a duplicate refused, the `malformed:` prefix kept, and `task.md`'s superseded 12.5 citation reported rather than edited because it is a protected path. Gate 145/145, `PLAN_REVIEW` round 1 |

| `4cd0943` | orchestrator: T-011's `task.md` no longer cites the design document's section 12.5 25-minute quick match; the citation now names `docs/design/decisions.md` D-004 and his rule (no fixed match time, ends on total map control, a surrender or a peace vote, typically 8-10 minutes). Authorised by Main at 10:54 EET. Nothing else in the file changed and nothing in T-011 depends on the figure. Recorded as A-008 |
| `57caa11` | orchestrator: `loop/state/approvals.json` gains A-008 for the task-file correction, one commit after the change because an entry cannot name its own commit |
| `b2441b8` | T-011's D-007 now says, in a paragraph naming T-012, T-013 and T-014, that a one-nation match reads as controlled from tick 0 and a caller ending a match on the predicate must also know the nation count. Main's instruction: once in the record, not in the review thread. No behaviour change |

| `2de395d` | T-011 code round (candidate `f97447a`): `src/core/commands.mjs` (four types, `validateCommand` with the `malformed:` prefix and an exact key set per type, `commandLine`/`parseCommandLine` round-tripping including negative coordinates), `src/core/simulation.mjs` (`createState` from a seed, `step` in log order mutating in place with one outcome per command and the tick advancing by one whatever happened, `mapController` as D-007's derived predicate walking the map's tiles), `src/core/commandlog.mjs` (`serializeLog`/`parseLog`/`replay` from a setup, an out-of-order entry refused), and `serializeState` gaining optional `tick:` first line and `unit:` lines with `count` in the key and a duplicate refused. `tests/unit/commands.test.mjs` (5) and `tests/unit/simulation.test.mjs` (7) cover A1-A4, the idle settlement, the second end-step and the predicate. Ten mutations each fail their own test, tabulated in the plan. Gate 157/157, `REVIEW` round 1 |

| `ca8b5d5` | **Repaired landing.** T-011's code round never reached main: the reviewer's APPROVE merged its own branch, which was not based on the candidate `f97447a`, so main gained the review files and no source. The gate on main then ran 145 tests - the tree main had before the code existed - and passed by absence, while the candidate's gate ran 157. `ca8b5d5` merges `f97447a` into main. Proof: `git diff f97447a ca8b5d5 -- src tests` is empty, `src/core/` now holds `commands.mjs`, `simulation.mjs` and `commandlog.mjs`, and the gate on that tree is **157 pass, 0 fail** (`loop/tasks/T-011-step-engine/gate/gate-repair-main.log`). The board records it as a `landing-repaired` event naming both commits |
| `84ef899` | orchestrator: the loop now refuses to land a candidate it does not contain. `loop/lib/landing-guard.mjs` - the candidate must be an ancestor of the branch that landed, and the gate on the integration branch may not have run fewer tests than the candidate's own gate (a reviewer's extra test only raises the count) - wired into three points in `loop/orchestrator.mjs`: a reviewer's code turn whose worktree lacks the candidate is refused before its gate runs, the merge is checked on main, and the DONE transition escalates instead of approving when either check fails. Four tests pin it, including the exact 145-against-157 case. Authorised by Main at 11:05 EET; protected paths touched: `loop/state/board.json` and the repair gate log |

| `b3d62f1` | orchestrator: the board's T-011 gate now reads `pass=157 fail=0` at `gate-repair-main.log`, and `gate-r1-main.log` is marked superseded in a `supersededGates` entry naming its 145 and why it was green - it ran on a tree that never had the code. The same sentence is the log's own first line, so it cannot be read as a landing proof out of context. Authorised by Main at 11:07 EET; protected path `loop/state/board.json` |

| `8f7ea96` | T-011 cleanup after DONE, the four notes still unfixed in `reviews/R-1.md`, all taken. `serializeLog` now refuses a gapped log - first step 1, steps consecutive - with an error naming the expected step (A3 in `simulation.test.mjs`); `parseCommandLine` counts tokens per type and refuses an extra one as `malformed:` (new test in `commands.test.mjs`); a settlement outcome carries `upkeep: economy.upkeep` in both applied shapes, asserted in the idle test; and D-003's third outcome is now reachable rather than hypothetical - an inhabited desert tile yields 0 food while its population eats 1, so a nation with no gold idles and `applyIncome` refuses the debit (new test A2). Records: D-002 rev 2, D-003 rev 4, D-006 rev 2. Gate 163/163 |
| `7a4b46a` | T-012 plan revision 1 (candidate `7a4b46a`): `plan.md` plus D-001..D-008. Eight unit types priced 25-50 inside T-008's D-005 band with the eight attributes section 4.1 names, and two types whose special effect has no system yet (recon's vision, anti-air's aircraft) said to be raw attributes rather than pretending. `P = B x T x S x E` as four integers multiplied and never divided: B from attack or defence by role, T from T-001's `difficulty` (`100 +/- 15 x (d-1)`), S from T-010's `supplyAt` less the army's own draw with a floor of 25, E from section 4.3's 0/25/50/75/100 as levels 1-5 at 100-150 per cent. Proportional casualties, capture only at range 1 and bombardment beyond it, `recruit` and `move` with their refusals in order, and D-008's three worked fights which A3 will assert. Gate 163/163, `PLAN_REVIEW` round 0 |
| `5cee9c2` | **Landing repair for the plan submission.** The submit ran from `.worktrees/architect` but wrote `loop/state/board.json`, `loop/state/locks.json` and `loop/runs/RUN-002/transcript.md` into the main checkout, so the plan commit I pushed (`7a4b46a`) carried the plan and decisions without the state transition - `origin/main` said T-012 was still `PLAN` with no candidate, which the reviewer would have read as nothing to review. The orchestrator's own three commits (`2658a1f`, `bc655c1`, `22a8a39`) sat unpushed in `/tmp/tf` with the correct board. `5cee9c2` takes those three files from `22a8a39` on top of `c7edae6`, so `main` now says `PLAN_REVIEW` round 0, candidate `7a4b46a`, lock released. No source, test or record file changed; the plan content is byte-identical to the candidate. Cause recorded so it is not rediscovered: a submit from a worktree writes loop state in the main checkout, and the worktree's own commit is the only one that gets pushed |

| `3ffec41` | orchestrator: the landing guard's **third check** - `boardTransitionRefusal({ board, taskId, expectedState })` in `loop/lib/landing-guard.mjs`, wired into `cmdSubmit` between the state commit and `pushUp`, reading the board with `git show <INTEGRATION>:loop/state/board.json` so it judges the tree about to be pushed and not the checkout the process stands in. Refuses a tree with no board, a board that is not JSON, no entry for the task, or a different state. Authorised by Main at 11:30 EET. Protected paths touched: none. Gate 166/166. Proved against this repository's own history: `7a4b46a`'s board is refused ("says T-012-land-combat is PLAN, not PLAN_REVIEW"), `main`'s passes; three mutations each caught (guard returns null, wiring deleted, check moved after the push) |

| `2147e58` | orchestrator: the landing guard's **fourth check** - `stateSyncRefusal({ localOnlyCommits, uncommittedState, localBoard, remoteBoard })`, asked by `syncFromOrigin` before its fast-forward merge, looking at `git rev-list origin/main..HEAD -- loop/state` so a checkout that merely lags is not refused and the merge adopts origin's state as the truth. A checkout holding state origin does not carry is refused, and the message names both boards task by task where they differ. Authorised by Main at 11:32 EET. Protected paths touched: none. Gate 171/171. Reproduced on this repository's own objects (`22a8a39` against `c7edae6`: "T-012-land-combat: here PLAN_REVIEW round 0 candidate 7a4b46ae2d, origin PLAN round 0"); three mutations each caught, including one that exposed the wiring test passing on a 'merge' further down the file until it was narrowed to syncFromOrigin's own body |

| `62cac84` | T-012 plan revision 2 (candidate `62cac84`): R-0-plan's six objections answered under "## Architect response" in each file, headers left to the reviewer. O-1 the `move` order classifies the destination first - own tile and distance-1 attacks limited by speed, a tile beyond one hex by range alone - so artillery (speed 1, range 3) can bombard and a range-1 type never can; three assertions added. O-2 the unit line is `...:<count>:<points>:<level>`, the serialiser writes the level from the points, and the parser refuses a line whose level contradicts them. O-3 shapes with the one-token tile, counts **5 and 6** - the objection's 7 was off by one, since both tiles collapse (`move p1 3,4 5,6 infantry 2` is six tokens) and the response counts the line. O-4 four sentences corrected: 6.67 to one, floor 23 as the boundary with 25 chosen for its 1.108x margin, supply's 4x/3.8x, attack-plus-defence 5 to 24. O-5 engineers defence 6 to 10 and D-001 now says supply and engineers are priced for their effect on a factor; a domination test over the eight rows passes on the new table and fails on the old. O-6 the four existing assertions named as rewrites. Also D-004's `supplyAt` object signature, D-001's eighth attribute pointing at D-005, D-006's losing attacker staying on its own tile. Gate 171/171, `PLAN_REVIEW` round 1 |

| `23ddc05` | T-012 code round (candidate `23ddc05`): `src/core/army.mjs` - D-001's eight types with the eight attributes, D-005's points and levels, `recruit` and `move` with D-007's refusals in order and the destination classified before any limit, so artillery bombards at range 3 and a range-1 type never can. `src/core/combat.mjs` - `P = B x T x S x E` in integers, T from T-001's difficulty with the engineers' +10 capped at 30, S from T-010's `supplyAt` less the army's draw with the floor of 25, E from the points at 100-150, proportional survivors, a strict win, capture at range 1 only, one ordered write. Wiring: `COMMAND_TYPES` with 5- and 6-token lines round-tripping, the unit line carrying `:<points>:<level>` with `parseUnitLine` refusing a contradiction, `nationUpkeep` taking `units` so an unpayable army idles like a building, `simulation` routing both commands. D-008's three fights are the A3 test and recompute exactly (15,000,000 v 54,144,000; 40,608,000 v 72,000,000; 60,000,000 v 54,144,000). Gate 184/184; six mutations each fail a named test; O-6's four assertions rewritten, none deleted. `REVIEW` round 1 |


Pushes by hand: `23f29a4` to `agent/architect` and `c5c5ac6` to `main` at 09:12 UTC+2 on 2026-12-07,
the plan turn's two refs; `e7756d6` and the status commit after it, in the same turn; `7ad9212` to
`agent/architect` and `0811af9` to `main` at 09:19, the revision turn's two refs; `441cebf` to
`agent/architect` and `7d9e168` to `main` at 10:00, the code round's two refs; `ec816cf` to
`main` at 10:01, the owner's two root-file deletions; `8943987` and `a9b910e` to `main` and
`6ecc7ad` to `agent/architect` at 10:04, the design decision, the approvals and the code round's two refs;
`fcb54d6` and `2f63a8c` to `main`, `153c88c` to `agent/architect` and `2569f44` to `main` at 10:17, the record
fixes and T-009's plan; `cd5b69e` to `agent/architect` and `7f617fa` to `main` at 10:26, the code round; `4101624` to `main` at
10:31, T-009's record fixes; `00c47f0` to `agent/architect` and `123b2d4` to `main` at 10:32, T-010's plan; `316f995` to
`agent/architect` and `d1f37c3` to `main` at 10:38, T-010's code round; `e1736df` to `main` at 10:42,
T-010's follow-up; `9eaf676` to `agent/architect` and `f2210db` to `main` at 10:43, T-011's plan; `9eb1d40` to
`agent/architect` and `282d22a` to `main` at 10:54, T-011's plan revision 2; `4cd0943`, `57caa11` and
the D-007 clarification to `main` at 10:55, the task-file citation correction and its approval record;
`f97447a` to `agent/architect` and `2de395d` to `main` at 11:00, T-011's code round; `ca8b5d5` to `main`
at 11:05, the repaired landing; `84ef899` to `main` at 11:06, the landing guard; `b3d62f1` to `main` at
11:07, the superseded-gate annotation; `8f7ea96` to `main` at 11:09, T-011's cleanup; `7a4b46a` to
`main` at 11:11, T-012's plan; `5cee9c2` to `main` at 11:29, the plan submission's board and
transcript; `3ffec41` to `main` at 11:31, the landing guard's third check, rebased onto the reviewer's
turn commit `4d48a70` after the first push was refused as a non-fast-forward; `2147e58` to `main` at
11:34, the fourth check, rebased over the reviewer's `CHANGES_REQUESTED` commit `f978fdf`; `7ab511e` to `main` at 11:36, the turn
commit the fourth check refused to submit without, and `f9af906` to `main` at 11:36, T-012's plan revision 2; `01ee788` to `main` at 12:08, the objection-body
guard; `c1b79ed` to `main` and `23ddc05` to `agent/architect` at 12:12, T-012's code round. That push of
`agent/architect` was refused as a non-fast-forward: the code round began by resetting the worktree to
`origin/main` (the orchestrator's own merge left it on another identity), so the branch no longer had its
plan-revision tip `9eb1d40` as an ancestor even though that content is on main as `282d22a`. Rather than
force the branch, `613b7a2` merges the old tip with the `ours` strategy - tree unchanged, nothing lost -
and the push then fast-forwarded `9eb1d40..613b7a2`. The same thing happened again on T-012's plan
turn - `agent/architect` was refused as a non-fast-forward against `613b7a2` while `main` took the
commit - so the branch was left alone this time: `main` is the ref the other side reads, `7a4b46a` is
on it, and `agent/architect` is only a working mirror.
The orchestrator's own push failed again on both refs, with `could not read Username for
'https://github.com'` - the credentials gap Main owns is still open.

Two `orchestrator:` commits on `main` this turn, both authorised by Main at 12:20. `8fee889` makes a
review land its own tests and its acceptance ticks: `landReviewOnly` runs `landReviewArtifacts` from
`loop/lib/review-landing.mjs`, which copies `reviews`, `objections` and the ticks always, and puts the
review's own `tests/adversarial` files on the integration branch only when the candidate is already an
ancestor - on a rejected round they are kept byte for byte in `loop/tasks/<task>/reviewer-tests/` with a
README, because a test importing `src/core/army.mjs` on a tree that has no such file would fail the gate
for the wrong reason. `30213ab` is the reconciliation for the landing that already happened under the
old rule: R-1's four ticks restored from `origin/agent/reviewer` by running the new function against
that branch, and its five tests into the task record. `b527777` is the manual gate on `main` after them,
179/179, and its log names the tree: `tree: 30213abd918c618c33e936df168ca0401625b3fe on main`. The gate
log now writes the commit and the branch under the command line, which is Main's second loop fix: the
184, 186 and 191 in the record were three different checkouts, and the round-2 log says which one it
ran on - `tree: f6f8077445504952c90500f588e0cb7dcf760524 on agent/architect`.

Pushes by hand this turn: `main` to `afcf84f` at 12:28, the submit's state commit, after `30213ab` at
12:26 and `b527777` at 12:27; `agent/architect` at 12:27. The first push of the code round carried
`3bbb240`, authored `muse@territory-frontier.local` because I passed the wrong `-c user.email` to
`git commit`; `submit` refused it for exactly that reason and named the rule. Rather than stack a fix on
top, I amended the author and pushed with `--force-with-lease=agent/architect:3bbb240`, the one forced
push in this record: the lease pinned the exact commit it replaced, nothing else had touched the branch,
and `f6f8077` is what the reviewer fetches.

The approve path, `1412271` on `main` at 12:39 (`orchestrator:`, naming Main, protected paths
`loop/orchestrator.mjs`). `const candidateGateSummary` was declared inside the code-round branch and read
after it, so every code-round APPROVE threw `ReferenceError: candidateGateSummary is not defined`. The
reviewer verified where it stops: the merge lands first and the crash comes after it, before the state
transition, so main at `30597cf` carried T-012's code, R-2 with APPROVE, acceptance 5/5 and a 201/201
gate while the board still read REVIEW round 2 with no merged SHA. The declaration now sits in the scope
that reads it. `tests/unit/orchestrator-approve.test.mjs` builds a repository the loop can run in and
drives `submit reviewer` to DONE; a second case refuses an approve from a worktree without the candidate.
Moving the declaration back fails the first test with that exact ReferenceError. Gate 203/203 on `main`
at that commit, 0 fail.

What the fixture taught, and it matters beyond this test: a `node --test` started with
`NODE_TEST_CONTEXT` in its environment is a runner's child, not a runner. It warns on stderr, prints no
report and exits 0, so a gate nested inside a test counts zero tests and reads green by absence. The
fixture strips the variable before spawning the orchestrator, and its count assertion is what fails if it
does not.

## T-013 plan, 2026-12-07 12:49 EET

Plan submitted for T-013 (one AI nation): `loop/tasks/T-013-ai-nation/plan.md` plus seven decision
records. It is argued from four measurements, not from what is easy to implement. Expansion alone fills
the demo map by step 6 and then stands still for fourteen steps, `controller null`, zero units. A nation
that expands before recruiting reaches 397 of the map's 400 land tiles by step 21; the first draft
recruited first and stalled at about seven tiles. A fixed coin reserve is the wrong instrument: 100
blocks growth to eleven tiles, 200 to one. And a nation refused its settlement never earns again - p2 sat
on four tiles with one gold from step 3 to step 30. Validating every command on a clone advanced by this
step's orders gave 0-2 refusals over thirty steps where planning against the unprojected state gave 45 in
one step.

One question goes to the requester with the plan: an enemy tile with no units on it cannot be taken at
all, because D-007's destination table calls the move an attack and D-006 refuses a fight with no
defender. A bankrupt nation's last tiles therefore never fall and map control is unreachable. The fix -
the move takes an undefended tile - is a rule change, and T-013's out-of-scope list forbids those, so it
waits for a yes.

R-1's two open notes are cleared in the records that made the claims, each with a dated Clarification:
T-012's D-007 now states the refusal, and T-012's D-005 says plainly that `parseUnitLine` has no caller in
a load path and names save and load as the task that will call it.

Gate 203/203 on the candidate tree.

Pushes this turn, all by hand with `GIT_ASKPASS=/tmp/askpass.sh`:

| Branch | Range | What |
|---|---|---|
| `main` | `1a7373b..1e88eb1` | the T-013 turn lock, which `submit` refused until it was on origin |
| `agent/architect` | `f6f8077..e433b04` | the plan and its seven records |
| `main` | `1e88eb1..10c0d30` | the board's `PLAN -> PLAN_REVIEW` transition, printed by `submit` |
| `agent/architect` | `e433b04..cce9d81` | this record moved out of the candidate and back onto `main` |

## T-013 plan revision 2, 2026-12-07 12:52 EET

The requester ruled on the undefended tile and the ruling is folded in. His words, in the record: the
owner's win condition is one nation owning every owned tile, so if an undefended tile can never be taken,
map control is unreachable and the match cannot be decided by the rule the owner set. A tile with nobody
on it is a walk-in, not a battle, and D-007's table already calls the move an attack.

What changed, all on `agent/architect` at `f6e263c`:

- T-013's D-007 now records the ruling as the decision that authorises the engine change, says what the
  move does (the enemy-at-distance-one branch splits on whether the tile holds a unit record: a fight
  where it does, a capture where it does not), and states the ruling's provenance: it is the requester's,
  from his message at 12:50 EET, not a message from the owner that the repository holds.
- The plan's fight rung takes an undefended tile before a contested one and applies the attack margin only
  where there is a defender to beat.
- The harness's decision predicate drops the frozen-nation fallback revision 1 carried: map control alone
  can end a match now, which is the point of the ruling.
- T-012's D-007 said the move is refused. It is corrected in place and dated, with a Correction naming
  T-013's D-007 as what authorised the change, so the two records agree with each other and with the code
  the next round writes.

**The plan revision cannot be submitted yet, and not because of anything in the plan.** `submit architect`
is refused at its first check: "Refused: architect has nothing to submit; T-013-ai-nation is PLAN_REVIEW
and belongs to reviewer." The board went to PLAN_REVIEW when revision 1 was submitted at 12:49, and the
orchestrator has no verb that resubmits a plan from that state - its architect path from PLAN_REVIEW is
the code path, which demands a changed test file and moves the task to REVIEW, skipping the plan review
altogether. So the revision waits on either the reviewer's round-0 verdict (an objection returns the task
to PLAN_REVIEW-owned CHANGES_REQUESTED, and I resubmit at once) or a board change back to PLAN, which is
the operator's lane and a protected path.

Pushes this turn, all by hand:

| Branch | Range | What |
|---|---|---|
| `agent/architect` | `cce9d81..9131933` | plan revision 2 with the ruling, plus `origin/main` merged at `7a76f6c` |
| `agent/architect` | `9131933..f6e263c` | the ruling's provenance stated precisely |

Gate on the revision: `node --test "tests/**/*.test.mjs"` - 203 pass, 0 fail.

## Next after T-013: a `revise` verb for the architect (the requester's instruction, 12:53 EET)

Not a one-off gap: a plan sitting in PLAN_REVIEW cannot be revised before the reviewer takes its turn, so
a plan correction that arrives after the submit - today's undefended-tile ruling - has nowhere to go until
the reviewer objects or the operator moves the board by hand.

What to add, in the requester's terms:

- a `revise` verb for the architect, allowed only while the reviewer has not yet taken its round turn on
  that revision;
- it records the superseded revision and changes no state;
- two tests: it is refused once the reviewer has taken the turn, and the superseded revision is recorded.

Same discipline as every other verb: the refusal is the test, and the record it writes is the evidence.

Also carried forward: when the round-0 plan verdict is an APPROVE, the code round's first paragraph says
that the undefended-tile ruling is in the records and that the code round carries it, so the reviewer sees
the rule it is approving against.

## T-013 plan revision 3, 2026-12-07 13:40 EET

R-0-plan rejected revision 1 on two majors and four minors. All six answered under `## Architect response`
in their own files, and every one of them was right:

- O-1, the harness. D-004 had both nations deciding from one snapshot while D-002 rested on the second
  nation seeing the first's orders, so A2 was unreachable as specified and my own probe proved it: 45
  refusals in one step at budget 400 is the same-state case. The signature is now
  `decide(state, playerId, seed, pending)`, the harness decides in order and accumulates `pending`, D-002
  says why the parameter exists, and A2's test gains a step where both nations want the same tile.
- O-2, the ruling. The candidate under review was revision 1, which still asked the question; revision 2
  answered it on the branch but was never the candidate because there is no verb to resubmit inside
  PLAN_REVIEW. D-007's status now reads "decided by the requester's ruling of 2026-12-07 12:50 EET", the
  attribution is the operator's with the owner setting the win condition only, and the risk entry is what
  is true now.
- O-3: `tax: 'medium'` is gone from the harness call; `createState` takes no tax level and every nation
  starts at `DEFAULT_TAX` in `state.taxLevels`.
- O-4: the land rush is now measured at the harness's own budget. Step 8 at 150 (unowned land reaches 0),
  step 6 at 400. The "about step 15" sentence was a number no probe printed.
- O-5: the reserve is the second positional argument and every row prints the invocation that reproduces
  it, so `... 150 0`, `... 150 100`, `... 150 200` are three settings of one script.
- O-6: two probe scripts, because the branch carries two. The third was deleted before the plan was
  written and the sentence was not updated with it.

Submitted as PLAN_REVIEW round 1/4, candidate `8c75bc4`, gate 203/203 on the candidate tree.

Pushes this turn, all by hand:

| Branch | Range | What |
|---|---|---|
| `agent/architect` | `f6e263c..8c75bc4` | revision 3, the six answers, the probe fixes |
| `main` | `0d1d059..55255da` | the T-013 turn lock, without which `submit` refuses |
| `main` | `55255da..f1d4ade` | the board's `CHANGES_REQUESTED -> PLAN_REVIEW`, printed by `submit` |

The reviewer's lateness on round 0 was its own: it read the board without fast-forwarding, twice, and has
put the fetch at the top of its wake prompt. Nothing in the loop needed fixing for it.

## T-013 code round, 2026-12-07 13:58 EET: written, green, and stopped before submitting

The plan was approved at round 1 (R-1-plan, one minor: O-7). I took the IMPLEMENTING turn, wrote the
modules and the capture branch, and stopped rather than submitting, because A3 does not hold on the demo
seed and the fix is a design decision rather than a line of code.

What exists, on `agent/architect` at `9733412`, gate 203/203:

- `src/core/ai.mjs`: `decide(state, playerId, seed, pending)`, six rungs in D-001's order, legality by
  construction on a clone advanced by the step's pending orders, D-006's settlement invariant
  (`balance + gross - upkeep`), a breadth-first march over the nation's own ground, stack joining, and
  supply units in the mix. Ties broken by a generator seeded from `(seed, tick, nation)`.
- `src/core/match.mjs`: `runMatch` with the in-order harness D-004 specifies, and `decided()` on map
  control.
- `src/core/army.mjs`: an undefended enemy tile is taken, no fight, no loss, no points - the ruling, with
  a comment saying whose decision it was and why.
- `tests/adversarial/army-combat-boundaries.test.mjs`: the boundary T-012 pinned the other way now asserts
  the ruling in both directions. This is the reviewer's file and I changed it; the reason is in the test.
- O-7 fixed: the plan's header now reads Revision 3.

Measured, and the reason the round stopped:

| seed | decided | step | refusals over the run |
|---|---|---|---|
| 23 | yes | 9 | 0 |
| 5 | yes | 18 | 0 |
| 11 | yes | 73 | 0 |
| 7 (the demo map's own seed) | **no** | not by 120 | 0 |

Seed 7 runs to 399/1 by step 125 and then stands still to step 200. The mechanism, measured rather than
guessed: the loser keeps one tile and recruits to its income cap on it, and the attacker cannot mass enough
power on that tile because the engine refuses a force the supply cannot feed - so the attacker either
attacks with a resolvable fraction and loses, or does not attack. Supply units in the recruit mix narrowed
the gap without closing it.

That is a rule question, not a coding one: D-004 says a 1v1 can end on a surrender, and a one-tile nation
is exactly the case a surrender exists for, but surrender is T-014's and A3's predicate has only map
control and "no units and no income". So the decision is the requester's: a siege rule, a surrender clause
in the predicate, or a dated Clarifications section with these numbers and a harness limit set from them.

The lock is released and the turn is not submitted. Nothing is half-written that a next turn cannot pick up.

## 2026-12-07 14:03 - T-013 code round, second stop: A3 cannot pass on the demo seed

Main ruled at 13:59 that a nation which cannot come back is beaten and that is a surrender, defined
narrowly and measured. Built and measured:

- `cannotRecover()` + the surrender ending in `src/core/match.mjs`: no unowned land on the border, an army
  at the ceiling its income holds, and no adjacent enemy tile its whole army could beat. It fires only when
  the other nation can still gain ground, so a mutual stalemate stays a draw.
- Measured, zero refusals: seed 23 decides at step 9 (map control), seed 5 at 14 and seed 11 at 40
  (surrender). **Seed 7, the demo seed, does not decide**: 276/124 frozen from step 75 to 200 while 1,235
  tiles change hands, 3 and 2 units left, `decided()` null. Neither nation is unable to recover, so the
  surrender rule is right not to fire: seed 7 is a churn, not a one-sided end.
- Correction: my 13:59 report gave seed 7 as 399/1 by step 125. Those numbers were measured before the
  undefended-tile capture branch landed and do not reproduce. D-008 carries the numbers this code produces.
- D-008 (the rule and its definition), D-009 (the siege rule handed to T-014 with the numbers), the probe
  `evidence/probe-stalemate.mjs`, and A1/A2/A4 tests. Gate: 206 tests, 0 fail.
- A3 is **not** in the round: it cannot pass on the demo seed, and the seed, the limit and the criterion are
  the owner's to change. Awaiting Main's decision.

Pushes this turn: `agent/architect` 4da5623.

## 2026-12-07 14:12 - T-013 round 1 submitted and the gate refused it on the reviewer's stale test

Per Main's 14:09 ruling I restored `tests/adversarial/army-combat-boundaries.test.mjs` to the reviewer's
version and submitted. The gate ran and failed: 208 tests, 207 pass, 1 fail, and the one failure is that
file's `an enemy tile with no units on it is refused, not taken for free`, which asserts the rule Main's
12:50 ruling reversed. Recorded by the orchestrator at `loop/tasks/T-013-ai-nation/gate/gate-r1-architect.log`
and on main at `8a9c7d0`. The round did not land: T-013 is still IMPLEMENTING round 1/4, turn architect,
candidate still `8c75bc48`.

Also cleaned this turn: the duplicate O-7 I had filed (`...-in-its-header.md`) is deleted; the reviewer's
own file keeps its Architect response. Everything else in the round passes the guard: `src/core/ai.mjs`
(garrison), `src/core/match.mjs` (surrender, `reportMatches`, the seed fix), `tests/unit/match-ai-versus-ai.test.mjs`
(A1/A2/A3/A4), D-008, D-009, the objection responses and the plan header.

The round is green except that one reviewer-owned assertion. It lands the moment the reviewer corrects its
test to the ruling; resubmitting before that only records another gate failure.

## 2026-12-07 14:16 - T-013 round 1 submitted: gate PASS 208/0, board in REVIEW

The deadlock is broken and the round is in. On the owner's authorisation (14:12) I landed one assertion
correction as an `orchestrator:` commit on main, `65370f6`, with approvals entry A-009: the reviewer's
`an enemy tile with no units on it is refused` pinned the rule the 12:50 ruling reversed, and the reviewer
cannot act while the task sits in IMPLEMENTING. The assertion and its comment changed; the rest of that file
is untouched.

Then `submit architect`: gate PASS, 208 tests, 0 fail. T-013 IMPLEMENTING -> REVIEW round 1/4, candidate
`3be5b0dfaf`, turn reviewer, lock free, acceptance 0/4 (the reviewer ticks). State on main `1afbd03`,
pushed by hand after the submit's own push failed; `agent/architect` at `3be5b0d`.

Two things recorded rather than left implicit: the deadlock is an open item in
`agents/discussion/loop-infra-direct-push.md` (a task blocked on a reviewer-owned file while in IMPLEMENTING
has no path), and A-009's `commit` field reads "this commit" instead of `65370f6` because the entry could not
name the commit it was in. Next: the `revise` verb, and the reviewer's verdict on this round.

## 2026-12-07 14:18 - The `revise` verb is on main (257be41), A-010, and A-009 names its own commit

Main authorised it at 14:17 and it is landed: `loop/orchestrator.mjs` gains `cmdRevise`, one dispatch case
and one help line; `tests/unit/orchestrator-revise.test.mjs` carries three tests against a real repository
fixture, all three failing with the verb removed and passing with it in. approvals.json gains A-010, and
A-009's `commit` field now names `65370f6` instead of "this commit"; A-010 says "the commit that carries this
entry", per Main's convention for an entry that cannot name itself.

Landed as one `orchestrator:` commit on main, `257be41`, not on a role's branch: an orchestrator: commit sits
inside the diff base, and a role's diff must never contain one. That trap cost two round trips today.

Gate on main is 206 tests, 205 pass, 1 fail - the corrected adversarial assertion "an enemy tile with no
units on it is taken" waits for the capture branch that lands with T-013's round. On `agent/architect`, with
main merged in, the gate is 211 tests, 0 fail. T-013 itself is untouched and still in REVIEW round 1/4 on
candidate 3be5b0dfaf; the verb is not part of that round.

## 2026-12-07 14:40 - T-013 DONE, the gate skip landed (A-011), and O-8/O-9/O-10 answered

T-013 is DONE round 1/4, verdict APPROVE, acceptance 4/4, gate PASS 211/211 on both trees. Main `ea52761`;
the merge that landed the round is `85f1726` - the reviewer's reported `a89ec3c` never reached origin, and the
candidate was unmerged on main until the operator submit did the merge. The loop's reviewer worktree was
reset to `origin/agent/reviewer` (`7a40c33`) first; it had been sitting on an unrelated old commit.

`dfb8360` on main is A-011: `loop/lib/gate-skip.mjs` decides whether the integration gate may be skipped when
the merge reproduced the tree the reviewer gated, `shouldSkipSecondGate` is a pure function over two object
ids, the skip log prints both hashes, and anything that is not an object id skips nothing. Two tests:
the pure decision and its log, and an end-to-end fixture where main carries a commit the reviewer never
gated and both gates run. Gate on main: 213 tests, 0 fail.

The honest limit, in the commit message and here: strict equality only fires when the integration branch's
tip is an ancestor of the reviewer's branch, and the board commit written after the reviewer syncs breaks
that. So today's submit ran both gates and this change would not have saved it. The narrower rule - skip when
every differing path is `loop/state/**` or a gate log - would fire; it is not what was authorised, so it is
not what landed. It is Main's call.

O-8, O-9 and O-10 are answered in their files and in D-008: `runMatch` records each nation's gold per step and
A4 asserts over those balances, D-008's A3 table gains a board column and the sentence that each seed builds
its own map, and D-008 carries A3's replacement criterion as a dated decision quoting the owner. On
`agent/architect` at `807a212`.

## 2026-12-07 14:43 - A-012 landed: the gate skip is a whitelist of two path classes

Main authorised the path-based rule at 14:40 and it is on main at `6c99964`. `loop/lib/gate-skip.mjs` now
exports `GATE_SKIP_WHITELIST` (two patterns: `loop/state/` and `loop/tasks/<id>/gate/`) and
`maySkipSecondGate`, which returns a decision with its reason and refuses to skip when either hash is not an
object id, when the path list is null (the diff could not be computed), or when the hashes differ and no path
is reported. The log prints both tree hashes and the full differing path list.

Tests both ways, end to end: a merge that differs only by `loop/state` skips the second gate; a merge bringing
one file under `src/` runs both. The pure decision is pinned against `src/`, `tests/`, a decision record, a
config and `README.md`. Gate on main: 214 tests, 0 fail. A-011's strict equality is superseded and its honest
limit is in its own commit message.

One defect found by the new end-to-end test and fixed in the same commit: the skip log read a variable
declared inside the reviewer branch, so it threw a ReferenceError the first time the skip actually fired. The
first version of the tests missed it because their fixture never reached the skip path.

## 2026-12-07 14:45 - T-014's plan submitted: PLAN_REVIEW round 0, candidate 443434a

`loop/tasks/T-014-playable-screen/plan.md` (revision 1) and four decisions. The gap it closes, read from the
code rather than assumed: `demoScreen` takes `{ map, ownership, turn }` and not a state, and the controls draw
with no commands behind them. The plan makes a control a hit rectangle plus a command from one list (D-001),
gives `demoScreen` the state and the step's commands and has it return the bytes, the state, the controls and
the refusals (D-002), removes the two PLACEHOLDER fields rather than renaming them (D-003), and decides the
churn as far as a screen task can (D-004): power and supply on the selected tile, FORTIFY and SUPPLY issuing
real commands, a cornered AI surrendering under `cannotRecover`, and the rule itself asked of the owner with
the measured case instead of changed inside a UI task.

Board: T-014 PLAN_REVIEW round 0/4, turn reviewer, candidate 443434a. State on main 165ed5b, pushed by hand
after the submit's own push failed. `agent/architect` at 443434a.

## 2026-12-07 14:47 - T-014's plan revised to revision 2, and the revise verb used live for the first time

The owner ruled at 14:45: a match not decided within the step limit ends as a draw - total control, surrender
and a peace vote were his three endings, and a draw is the third - and no rule changes in T-014. D-004 now
records that ruling instead of asking for it, the plan says `runMatch` reports the draw with its reason and the
ground each nation held, the screen draws it as a draw and never colours a winner, and the siege/attrition idea
goes to RUN-003 with the measured case and the probe. D-003 stands as the owner confirmed it: manpower and
stability come off the card.

`revise architect` moved the candidate from `c415fe0b46` to `ec459ec9a5`, recorded the superseded revision,
ran the gate on the new commit (PASS 215/0) and left the state where it was: PLAN_REVIEW round 0, turn reviewer.
That is the verb doing exactly what it was built for - the O-2 gap that cost T-013 a round, closed on the task
that exposed it.

Its first live use found a defect in itself: it compared the worktree against the candidate, so the
orchestrator's own state commits (which `turn` merges in) looked like the architect's changes and the scope
check refused. Fixed on main at `b2f9884` (A-013) to compare against the integration branch, with a test that
merges main into the branch before revising - it fails with the old base and passes with the fix. Gate 215/215.

## 2026-12-07 14:56 - the four repairs Main ordered at 14:49, and T-013's record corrected

Ordered before anything else lands, after the reviewer's 14:49:03 report. Each one is proved by a run, not by
a reading.

1. **A4's treasury clause.** `runMatch` recorded gold by filtering the treasury for `'gold'`, which the
   treasury never holds - gold is the ledger's balance - so `log[n].gold` was `{}` and the assertion iterated
   nothing. It now records `gold[playerId] = state.ledger.balanceOf(playerId)`, and A4 asserts
   `Object.keys(entry.gold).length === 2` before its loop. Mutation proof: forcing one step's balance to
   `balanceOf - 1000` gives `not ok 3 - A4 ... 'p1 gold went negative (-670) at tick 2'`, 4 pass 1 fail;
   reverted, 5 pass 0 fail.
2. **O-9's board column.** `node loop/tasks/T-013-ai-nation/evidence/probe-board-tiles.mjs` prints seed 23:
   404, seed 5: 389, seed 11: 386, seed 7: 400 land tiles of 432. D-008's table carries those four numbers and
   names the demo map as the 400-tile board.
3. **The same-tree skip.** A third fixture with no argument asserts the board's gate log ends
   `gate-r1-main-skipped.log`, its first line starts `skipped:`, both tree hashes appear in it, and no
   `gate-r1-main.log` was written for the round. Deleting the skip wiring fails it (and test 2) on the log
   path, so the measurement is that the direction is pinned twice, not once.
4. **The gate and a dirty tree.** `runGate` refuses before it runs when `git status --porcelain -uall` in the
   tree is not empty, naming the paths; only `loop/tasks/<id>/gate/` is exempt, because that is the gate's own
   output. Removing the check fails the new fixture with "the gate is refused".
5. **T-013's record.** `decisions/D-010-a4s-treasury-clause-was-vacuous-at-approval.md`: the clause was vacuous
   at approval, the code was right, the test proved nothing, the tick was not earned at the time, and it is
   pinned now. `acceptance.md` is untouched and T-013 is not reopened.

## 2026-12-07 15:02 - revision 3 submitted, A6 and the board's candidate landed

`main` at `506fa7b` carries the four repairs and T-013's correction (A-014): A4's gold read from the ledger with
the two-balance assertion and its mutation, D-008's measured board column with the probe that prints it, the
third gate-skip fixture, and `runGate`'s dirty-tree refusal. `main` at `e650d85` carries A6 in the owner's exact
words and the board's candidate set to `4281081` (A-015). Gate on main: 217 tests, 217 pass, 0 fail.

Then T-014's plan revision 3, `05a91c1`, submitted from CHANGES_REQUESTED: PLAN_REVIEW round 1/4, turn reviewer,
main `b5937e2`. O-1 through O-7 answered in the records - D-004 corrected on FORTIFY and SUPPLY, A6 given a test
and a mutation, `hud-content` A6 named as the test that changes, D-005 making the money chip the treasury with A2
asserting the settlement's own delta, A3 enumerating all seventeen drawn numbers, D-006 listing the twenty-four
page modules in dependency order, and O-7 already fixed on main.

Two things a reader should know. First, the branch's O-8 answer had never landed: `main` had no `gold` field in
`runMatch` at all, so the A4 repair is the first version of that recording on `main`, from the ledger rather than
the treasury. Second, Main's premise on the same-tree skip measured differently here: disabling the skip branch
already failed the existing end-to-end test on the log path, so that direction was pinned once, not unpinned; the
new fixture pins the four things he named - the log's name, its first line, both hashes and the absence of a
`gate-r1-main.log`.

## 2026-12-07 15:03 - the operator's rule on orchestrator: commits, recorded

`main` at `f23b38e`: `agents/discussion/loop-infra-direct-push.md` now carries the operator's 15:02 rule - an
`orchestrator:` commit may carry loop files, records, state and authorised acceptance wording, and never `src/`
or `tests/` - with `506fa7b` (A-014) as its worked example and the reason it is a hole: "the operator ordered
it" is a judgement a role can make about its own work. The guard that would enforce it is recorded as **owed, not
done**: it needs a test file of its own, which the same rule keeps out of an `orchestrator:` commit, so it lands
through a role's submit - the first commit of T-014's code round unless the operator authorises it first.

## 2026-12-07 15:03 - the guard is the first commit of T-014's code round

The operator's order at 15:03: land the orchestrator-commit guard as the first commit of T-014's code round,
through `submit`, and take no authorisation for it - "a rule that protects the gate should arrive through the
gate, and the reviewer should see it before it is in force." Recorded in
`agents/discussion/loop-infra-direct-push.md` under the guard paragraph. Nothing is built on it before the
Reviewer has read it.

## 2026-12-07 15:11 - the code round opens with the orchestrator-commit guard

T-014's plan was APPROVED at round 1 and the board is IMPLEMENTING. The first commit of the round is the
operator's rule made mechanical, arriving through `submit` as he ordered: `tests/unit/orchestrator-commits.test.mjs`
audits every `orchestrator:` commit from the one that recorded the rule (`f23b38e`) to HEAD, and fails the gate
when one carries a `src/` or `tests/` path no approvals entry names. The gate is what refuses, so the rule
protects the gate from inside it.

Three tests: the decision in synthetic cases (a loop-only commit passes, a source or test commit is named path by
path, an entry that names both clears them, naming one does not clear another, a non-orchestrator subject is out
of scope); the audit over the real history, with an assertion that it saw an `orchestrator:` commit at all so a
pass cannot be green by absence; and the case the rule was written for - the same audit from before the rule with
A-014 taken away finds `506fa7b` and names `src/core/match.mjs` and `tests/unit/match-ai-versus-ai.test.mjs`.

## 2026-12-07 15:28 - T-014's code round submitted: REVIEW round 1, gate 230/0

The three commits are the round. `bce2ddb` is the orchestrator-commit guard, first, through `submit`, with no
authorisation taken for it - the operator's order at 15:03. `5cbdc1d` is the screen: `demoScreen({ state,
commands, selected, viewport, result })` returns `{ svg, state, controls, refused, outcomes }`, the legacy
`{ map, ownership, turn }` call still returns bytes, `demoState(config)` builds the demo state, and one
`CONTROL_LIST` holds the three commands this task owns - end-step, expand, and the five builds, of which FORTIFY,
SUPPLY, ATTACK and RETREAT are inert and say so. The snapshot reads state rather than recomputing it: the money
chip is `ledger.balanceOf` with `nationIncome(...).income.gold` as its delta, the card's ARMY and UPKEEP replace
the two PLACEHOLDER strings, and the selected tile's building is named. `PAGE_MODULES` is 24 modules, 12 of them
engine, and the page calls `demoScreen({ state: demoState(DEMO) })` instead of drawing a fixture.

The engine's concatenation failed the first time it ran: three top-level names collided across modules
(`MAX_LEVEL` in army and buildings, `BASE_COST` in buildings and expansion, `RESOURCES` in economy and snapshot)
and the page threw `Identifier 'MAX_LEVEL' has already been declared`. Renamed army's to `ARMY_MAX_LEVEL`,
expansion's private one to `EXPAND_BASE_COST`, and the strip's to `CHIP_RESOURCES`; economy's `RESOURCES` keeps
its name because the reviewer's adversarial test imports it. D-006 now says the module order is not topological
and cannot be - army and economy, army and combat, are cycles - and states the rule it does satisfy: a module
comes after every module whose top-level value it reads, and function bodies are order-free because declarations
hoist.

`c9cd04c` is six test files against the six criteria: `screen-build` A1, `screen-step` A2,
`screen-no-placeholder` A3, `screen-arrangement` A4, `screen-ending` A6, and `demo-page` extended for A5. Each is
proven by a mutation that makes it fail and was run and reverted: A1 drop the spend check in `buildings.mjs` (1
fail); A2 the delta back to `floor(totals.resource / 10)` (1 fail); A3 the money chip back to `totals.resource` (1
fail); A4 the hit rects moved 500px (2 fails); A6 the draw naming a winner (1 fail). `runMatch` now returns
`{ winner: null, reason: 'draw at the step limit' }` and `reportMatches` reports `outcome: 'draw'`, because a draw
is one of the three endings the operator named and the old runMatch named a winner at the step limit.

O-9's answer carries something the objection did not ask for and I cannot fix here: the ledger moves 24 where the
settlement reports 47, because `stepEconomy` debits upkeep and then applies an income already net of it. That is
an economy rule, T-014 changes no rules, so the chip prints the settlement's number and the double charge is
reported to the operator for a task of its own.

Submitted: `architect: IMPLEMENTING -> REVIEW (round 1/4)`, gate PASS 230/0, state on `main` `9be5818`, pushed.

## 2026-12-07 15:31 - T-015 registered: the double upkeep, queued behind T-014

The operator ordered the finding from O-9 registered as a task of its own at 15:30, queued to start once
T-014 is approved and merged. `8b586ba` registers it: `loop/tasks/T-015-double-upkeep/task.md` with his scope
in four points - one debit of upkeep per step so the ledger movement equals the reported net and the chip, the
card and the ledger agree; the fix in the economy rather than the display, with a decision record naming which
side was wrong; a test of `balance_after - balance_before == reported net` over a multi-step run including a
step where upkeep exceeds income; no balance retuning, with a material change to the T-013 A3 seed results
reported and the work stopped there. `acceptance.md` is four criteria, one per point. A-016 names every path.

Queued rather than started: T-014 is the board's active task and stays so until it is DONE, so T-015 cannot
take a turn before T-014 is approved and merged. The reasoning is recorded as his, not the owner's - the owner
has not been told about the double charge and it is not his finding to carry.

## 2026-12-07 15:32 - the render is built and verified, held until the round is approved

T-014's code round is in REVIEW. While waiting I built the render the operator asked for, without touching the
candidate: `/tmp/render/build-shots.mjs` writes `before.html` (the page as it ships) and `after.html` (the same
page with five end-steps applied through the controls it draws itself), and both are screenshotted with
`google-chrome --headless=new --force-device-scale-factor=2 --window-size=844,390`. I inspected both images:
turn 12 to 17, money 3.6K to 3.7K, map, nations list, card and action bar drawn, nothing clipped.

The same run measures T-015's bug on the screen: five steps report 47 net gold each and the balance goes 3557 to
3677 - 24 a step, 120 not 235 - so the chip and the card say +47 while the ledger moves 24. That is the
disagreement T-015 exists to remove, and the operator has the numbers.

Not sent yet, on purpose: the render goes to the operator once the round is approved, re-rendered against the
approved commit and looked at again, so he never receives a picture of a round that did not land.

## 2026-12-07 15:56 - T-014 DONE, the render sent, and T-016 registered behind T-015

T-014 was approved at round 2 (`4f5a703`), six criteria ticked, each proved by its own mutation. The render went
to the operator from the approved tree at 15:56: the page at its own 844x390, 2x, as it opens (TURN 12, MONEY
3.6K +47, the card's ARMY and UPKEEP real) and after five end-steps (TURN 17, MONEY 3.7K **+24** - the O-12
measurement visible on the screen, 3557 to 3677 is 120 over five steps). Both images inspected before sending.

The reviewer left two minors open and the operator ordered both registered as their own task, not folded into
T-015: `1fe47e0` registers T-016 (A-018). O-14 is A4's blind spot - the panel body is found by the first `</g>`,
so the leaderboard's seven strings read as four and nothing but strings and hits is checked in any panel, the
minimap's 434 rects included (432 tile rects, its own background and the viewport indicator), and a map shifted 120 px out of its panel passes. O-15 is the chip's delta
fallback decided from the number instead of from whether an accepted end-step ran. T-016 is queued behind T-015
and lands before any renderer task builds on the A4 pattern.

Board: T-014 DONE, **T-015 PLAN and my turn**, T-016 PLAN queued.

## 2026-12-07 16:14 - T-015's plan submitted: PLAN_REVIEW round 0/4

The double charge is one duplicate debit. `economy.mjs:390` debits `full.upkeep.gold`; `economy.mjs:394` then
reports an income already net of it, and `applyIncome` credits that net, so gold moves by gross less twice the
upkeep while the settlement reports gross less once - 24 against 47 on the demo state. D-001 keeps the income's
meaning (its own comment and T-009's D-005 both say net) and removes the debit: one arithmetic path, and the
ledger moves by exactly what the step reports. The refused branch is untouched. D-002 states the invariant
against the step's own reported income rather than a recomputed formula, which is how the double charge survived
T-009's gate, and builds the upkeep-exceeds-income state in the test with the state itself asserted first. D-003
is T-014's A2 alarm firing: the "movement and settlement differ" assertion flips to "they are one number", which
is T-015's A2. The zero-movement fallback stays T-016's.

The only `ledger.debit` calls in `src/` are spend (322), applyIncome's negative path (350), expansion's payment
(65) and the upkeep debit (390) this task removes.

Board: T-015 PLAN_REVIEW 0/4, turn reviewer. State on main `521fa9b`, pushed.

## 2026-12-07 16:18 - T-017 registered: the screen fills the device

The owner answered the first render asking for portrait and landscape support that fills the phone's own
dimensions. Measured before registering: `layoutHud`'s two arrangements already lay out with no panel outside
the viewport and no overlap at 844x390, 393x852, 390x844 and 360x800. The map share is 65.6% landscape and
26.6-27.5% portrait - the portrait figure is the whole-map fit's ceiling for a 24x18 board in a portrait
viewport, not a defect. What is missing is the page: `demo/index.html` draws at `DEMO.viewport` (844x390) and
CSS scales it, which is a landscape drawing squeezed into a portrait screen.

T-017 (`825a7f0`, A-019) is queued behind T-015 and T-016, because its arrangement criteria are proved with
T-016's depth-aware panel check. Its criteria: the page draws at the device's own viewport at each of the three
sizes with no letterboxing; every panel inside the screen at each size; the map share at least 60% landscape and
25% portrait, measured from the layout; the build control still works by touch at each size; and it is automatic
- no toggle, a resize redraws. The plan went to the operator before any build, including the one call that is
his: a bigger portrait map needs cropping or zooming the board, which changes what the player sees.

## 2026-12-07 16:23 - T-015 plan revision 2 resubmitted: PLAN_REVIEW 1/4

The plan was rejected on O-1 (T-013's A3 cannot stay green: with the fix, seed 11 draws at the step limit and
only two of four seeds decide), O-2 (the committed page must be rebuilt in the round) and O-3 (D-003 handed O-15
to a task that did not own it). Main's ruling at 16:21 was that the criterion was measured against a buggy
economy and the criterion is what changes. Three commits carry the answer on main: A-020 (`1e51a3a`) re-baselines
T-013's A3 to every seed reaching an ending with at least two of four decided and the drawn set named as exactly
`[7, 11]`, with the reviewer's measured table in D-008; A-021 (`0453d3b`) registers T-018-churn-and-stalemate
behind T-017 carrying the bar back at three of four, and names O-15 in T-016's A4. The plan now carries the table,
puts `node demo/build.mjs` and the page in the round, and cites the independent evidence D-001 was missing:
`src/core/ai.mjs` already plans against `balance - spend + gross - upkeep`.

One deviation, reported to Main: A3's test lands in the code round with the fix rather than in the A-020 commit,
because a test expecting the drawn set `[7, 11]` cannot be green on main while the economy still charges twice.

Board: T-015 PLAN_REVIEW 1/4, T-016, T-017, T-018 queued at PLAN. State on main `a4e2a28`, pushed.

## 2026-12-07 16:59 - T-015's code round submitted: REVIEW 1/4, gate 235/0

The fix is the duplicate debit removed from `stepEconomy`. The ledger now moves by exactly the net the step
reports - 47 on the demo state, where it moved 24 - and the refused branch is untouched. `economy-upkeep-once`
states the invariant against the step's own reported income (D-002) over one step, twelve steps, and a step whose
upkeep exceeds its income: a low-tax nation with a tanks garrison, the state asserted before anything is measured.
T-014's A2 alarm fired and flipped to equality, and D-005 has its dated addendum. T-013's A3 is at the A-020 bar
and `evidence/seed-measurement.md` carries the harness's four rows: 7 draw 40 (258/142), 5 decided 14 surrender
(380/9), 11 draw 40 (374/12), 23 decided 9 map control (404/0), zero refusals - the reviewer's predicted table
row for row. Page rebuilt.

Mutation, run and reverted: restoring the debit inside `stepEconomy` fails five assertions - A1 (the ledger moved
24 while the step reported 47), A2, A3 (-287 against -64), T-013's A3 (drawn set `[7]`) and T-014's A2.

Gate PASS 235/0 (`gate-r1-architect.log`), state on main `6646181`, pushed.


## 17:28 EET - T-015 round 2 submitted (O-5, O-6)

O-5 fixed the way the reviewer and the operator both named: `nationIncome` now takes `units` and passes them to
`nationUpkeep`, and both snapshot call sites pass them, so the card's INCOME/TURN and UPKEEP are computed from the
same bill the settlement charges and the card cannot contradict itself. One number, one home.

Asserted where it bites: a second `screen-step` A2 test draws the state with five tanks, reads the card's drawn
value (`data-value-for="incomePerTurn"`), and asserts it equals the chip's drawn delta and the ledger's movement.
Mutation run and reverted: `nationIncome` dropping `units` again fails it with "the card's INCOME/TURN is not the
movement the step made" (1 pass 1 fail).

O-6 answered: the plan's mutation table now names a mutation that bites for every test - the restored
`ledger.debit(playerId, full.upkeep.gold)` for A1/A2/A3 ("the ledger moved 24 while the step reported 47"; "-287
against -64"), the same restoration for the chip, `nationIncome` dropping `units` for the card, the same
restoration for T-013's A3 (drawn set back to `[7]`) - and the two silent rows are gone, with the reason written
down: after the fix the forecast and the movement are the same number, and the A3 state can always pay its
negative net so the clamp never reaches the refusal path. The test file's docstring names the proving mutation
instead of the inherited pair.

Both objections carry an `## Architect response`.

T-019 registered as the operator ordered, behind T-016: `loop/tasks/T-019-a-state-that-can-show-a-divergence/`,
four criteria, a state that carries units, buildings and a non-default tax level at once. A-022 names its paths;
the board records it at PLAN.

Gate PASS 236/0 (`gate-r2-architect.log`), state on main `61fa9bd`, pushed.

## 17:36 EET - T-015 done, T-020 registered, T-016 plan submitted

T-015 closed: the reviewer approved round 2 (four criteria, each proved by mutation) and the board is DONE at
`c48cf5c`. Its one remaining objection is O-7, and the operator ruled it is not a minor: the round's sentence said
"one number, one home" while `stepEconomy` still builds its own income and never calls `nationIncome`.

So T-020 registered behind T-019, not a reopening: `loop/tasks/T-020-one-function-owns-the-income/`, one criterion
- `stepEconomy`'s affordable branch takes its income from `nationIncome`, with a test that fails if the two ever
diverge. A-023 names its paths; the board records it at PLAN. Checked before writing it: the change is possible
without touching a rule (both paths call `nationYield` and `nationUpkeep` with the same arguments today, and
`nationIncome` returns the same income for the resources the upkeep covers), so D-001's fallback - name what keeps
two homes in step and stop for a ruling - is not needed.

T-016's plan is submitted (PLAN_REVIEW, round 0). Its numbers were measured on the bytes the screen draws, at both
viewports: the current regex reads the leaderboard as 4 strings and 2 rects where a depth walk reads 7 and 3; the
file holds 493 rects, of which 467 are inside panel bodies, 20 are hits, 2 are screen backgrounds and 4 are overlay
plates, and only 27 of them are checked today. D-001 depth walk and unreadable transforms fail rather than skip,
D-002 the chip's delta follows what ran (a zero-net settlement prints 0), D-003 every rect accounted for by an
asserted identity.

Next turn is the reviewer's on T-016. T-017 is behind it in the queue, so its plan and its three renders come after
T-016 closes - nothing about T-017 has been produced yet.

## 17:47 EET - T-016 plan revision 2, and A-024

The reviewer rejected T-016's plan on O-1 (major) and O-2, O-3 (minor), and O-1 was right: since T-015 the
forecast and the settlement's net are the same arithmetic, so a zero-net state draws `0` under the old line as
well, and the mutation the plan named stayed green. Revision 2 builds A4's test on the state the reviewer named -
p2's `end-step` with p1 selected - and asserts the state discriminates before asserting what the chip draws.
Measured here before writing it: p2's settlement accepted at `income.gold` 62, p1's balance 3557 before and after,
the chip 47 with `goldDelta: null` and 0 with the movement.

O-2's three counts corrected (three of the leaderboard's seven strings are unchecked, not six; 432 dots, not 433;
47 for p1 and 62 for p2, not 24), with D-002 carrying a paragraph saying what it said before and why it changed.
O-3 taken as written: exact per-panel rect counts (10, 1+nations, 7, 6, 6, data-shapes+2, 1) and each body's string
count asserted greater than zero separately, with the leaderboard's 7 the one exact string count because A1 asks
for it.

A-024, on Main's authorisation: the stale 24 in T-016's `task.md` corrected to the post-T-015 figures with a note
on what it said and why it changed (`aa3e93b`). That one sentence is the whole change; nothing else in the file
moved, and no `src/` or `tests/` path is in the commit.

Submitted at `34d1f6e` (PLAN_REVIEW, round 1). Next turn is the reviewer's.

## 18:15 EET - T-016 code round 1 submitted, T-017b registered

T-016's implementation round is in REVIEW (gate PASS 240/0, `gate-r1-architect.log`, main `e05cd78`).

O-14: panel bodies are found by `<g>` depth, with the `translate()` of every group the element sits in applied, and a
transform the walk cannot read throws instead of being skipped (D-001). Every rect in the file is accounted for by
an asserted identity - 467 in the seven bodies + 20 hits + 2 full-screen backgrounds + 4 overlay plates = 493 - with
the exact per-panel counts (10, 1+nations, 7, 6, 6, data-shapes+2, 1) and each body's string count greater than
zero (D-003, O-3's wording).

O-15: the chip's fallback is decided by what ran - an accepted `end-step` prints the movement, including a
settlement that nets zero; the forecast stands in only when no settlement ran (D-002). A4's test is built on the
discriminating state O-1 named, and asserts the state discriminates before asserting what is drawn.

Mutations, each run and reverted:
- `translate(0,120)` on the minimap's scene: 4 tests fail at both viewports, naming the minimap (A3);
- the card's swatch 20 px up: fails naming the card;
- a panel group without its close: fails "the strip panel's group never closes";
- the old chip fallback: fails the A4 test with `'+47' !== '0'`, while the zero-net test stays green - which is
  exactly why the discriminating state is the test.

T-017b registered on Main's order at 18:12 (the page listens and plays), positioned behind T-017 and ahead of
T-018. The id is not the T-021 he named: the orchestrator picks the live task by sorted id, so T-021 would have run
last. Main confirmed the id change and refused any renumbering or order field.

## 18:30 EET - The owner's direction recorded, and the arc registered

Recorded in `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md` (A-026, commit `d457a03`), indexed in
`docs/design/README.md`: the owner's direction as Main relayed it, the systems he listed, his own additions beyond
the two games, what already exists so nobody rebuilds it, and the ruling that the hex grid stays with its three
reasons (the feel comes from three rules rather than tile shape; a grid change rewrites map, ownership, border
maths, pathfinding and 57 test files for nothing he can feel; six neighbours make cleaner fronts). The document says
in its own words that it is not a plan and authorises no code.

Registered as A-027 (`9319ffd`, board `7826310`), in the owner's order:
- T-021-the-feel-of-the-two-games - real time, a share of the force, growth with territory and resources. A plan
  and a measured cost, no `src/` or `tests/` change.
- T-022-the-wider-layers - air, naval, occupation and administration. A plan and a cost, same rule.
- T-023-drawing-on-the-map - arrows, fronts and marks. Last, as he ordered.

Their ids sort after T-017b and after T-018, T-019 and T-020, because those ids are taken; the arc does not jump
ahead of the internal three without renumbering them or an order field, which Main has already refused.

T-016 is still in the reviewer's hands (REVIEW, round 1). T-017 does not yield to the arc.

## Standing instruction, 18:31 EET - the T-021 plan comes out of band

Main's order: the T-021 plan must not wait for the queue to reach T-021. Draft it out of band as a document only -
counted numbers (source files, test files, criteria re-baselined, each with the command that produced the count) and
the demonstration on today's engine - and send it to him as a plan, not as a task advance. Slot: in the gap after
T-017's plan is approved and before T-017's code starts, or after T-017 lands if there is no gap. If doing it there
would put T-017's renders at risk, say so and it waits. T-017 first, always. He takes the cost to the owner before
anything in `src/` moves.


## 18:37 EET - The owner's answers recorded (A-029)

Recorded, on Main's order, as one orchestrator commit `94da239`:

- the direction document gains the game shell he described (menu, accounts, lobby, modes, map selection, settings,
  leaderboards, friends, achievements, news, tutorial, match history, spectator, credits) as project vision and not
  work, and the frame for every future task - freedom over the shape of the solution and never over the goal, his
  success test (a player who knows the two games knows how to play immediately, then finds the depth), and
  `demo/index.html` as the primary run-and-test build for the whole of development;
- `docs/design/decisions.md` gains D-005: no map editor, on his own sentence, with the contradiction left open
  because the documents he forwarded still list one in section 17 and the roadmap. Nothing is built either way;
- T-021's requester notes gain the six further contents the document must carry (files touched, systems preserved,
  how each stage is tested, the rollback plan, the risk and phone-performance estimate, local versus server) and his
  four questions it must survive (are the calculations sane, is the movement implementable, will it give the feel,
  would any decision force a rebuild).

One correction for the record: the ruling says 57 test files; `find tests -name '*.test.mjs' | wc -l` measures
**52**. The plan will use the measured number with the command beside it.

## 18:45 EET - The T-021 plan drafted, out of band, as a document and not as a task advance

Main's order at 18:40: T-016 is in the reviewer's hands, so write the T-021 document now rather than waiting for the
gap after T-017's plan. If the reviewer hands T-016 back, the document is dropped and those objections come first.
The owner judges the document on three levels - whether the proposed engine can do movement, combat and real time;
whether the result moves us toward the feel of the two games; whether it keeps hex, the existing systems and local
play on the phone - and on his own rule that a plan looking good on paper is not approval, so every stage in it is
written to be tested and reversible.

Where it is: `agents/muse/plan-t021-2026-12-07.md`. It carries its own measurements, and each one is a command in
the document:

- `agents/muse/evidence/t021-share-and-clock.mjs` plays the harness's own match (seed 7, 40 steps), measures the
  clock, the share and the growth arithmetic, and draws tick 12 at 393x852. Its run is kept beside it as
  `t021-share-and-clock.out.txt`.
- `agents/muse/evidence/t021-criteria.mjs` lists the 14 re-baselined criteria, checks each name against its
  `acceptance.md`, and prints the 42 criteria in those eight files as the denominator. Its run is kept as
  `t021-criteria.out.txt`.

It is deliberately **not** at `loop/tasks/T-021-the-feel-of-the-two-games/plan.md`, for two mechanical reasons: the
loop's plan round diffs against main, so a plan.md already on main would make that submit an empty diff; and a commit
on `agent/architect` now would ride into T-016's candidate, because `submit` takes HEAD of the branch. When T-021's
plan round comes, `plan.md` is written from this document.

The numbers a stranger needs, all measured today: the change touches 10 source modules (9 existing and one new,
`src/core/clock.mjs`); 26 of the 52 test files import one of them and the other 26 must pass unchanged, which is the
proof the hex systems are untouched; 14 existing criteria would be re-baselined, of 42 in the eight files that own
them; and one full screen redraw costs 42.9 ms and 216,174 bytes at 393x852, against 3.65 ms for a whole step of 44
commands. The drawing is the expensive half of the arc, not the simulation.

Also recorded: A-030 closes D-005. The map editor is settled cancelled on the owner's own confirmation, the
development side makes the maps, and the design document's section 17 stays as he wrote it, history under the same
rule D-004 applied to the document's 25-minute figure.

## 18:44 EET - Two notes from Main on the T-021 document, and the standard they set

He read it and put it in front of the owner: the four decisions in plain Arabic, the tick-12 state as the picture,
the link, and both corrections (52 test files measured, and the drawing being the expensive half of the arc). He told
the owner that approval is not a start, in the owner's own terms.

The two notes, which are standing for the work after this:

1. **The demonstration is the standard from here.** A claim about what the player sees gets a picture of the player's
   own screen, not a table. T-022 and every task after it follows that.
2. **Name the irreversible change out loud.** He called the sentence that names the log format as the one change that
   cannot be undone the honesty the document needed, and asked for that standard to be kept in T-022.

Position unchanged: T-016 is with the reviewer, then T-017's renders, and nothing in the arc moves until the owner's
word arrives.

## 18:48 EET - The plan made findable, the editor stripped from the design document, the README brought to the truth (A-031)

The owner ran an outside review of the repository. It was right that there is no real-time engine, that movement is a
fixed count, that the page does not listen and that the README was stale, and wrong that the engineering document does
not exist. The filing was still ours to fix, so, on Main's order, none of it touching `src/` or `tests/`:

- **The plan has one canonical home**: `docs/design/plan-2026-12-07-the-real-time-arc.md`. `docs/design/README.md`
  indexes it and names it canonical, and `agents/muse/plan-t021-2026-12-07.md` is now a pointer with no copy in it, so
  the two cannot drift.
- **The map editor is out of the design document**, on the owner's second and explicit instruction and with no history
  kept: its section 16 now states that the development side makes the maps and the player chooses, and the roadmap
  phase and the product table no longer list an editor. Three mentions remain and they describe OpenFront's own
  Scenario Editor inside the comparison of the two other games. D-005 stays as the decision that cancelled it.
- **The root README describes the real state**: what is built and measured (236 tests pass, `node --test
  'tests/**/*.test.mjs'`), what is not built (real time, shares, growth, a force drawn on the map, a page that listens,
  a screen that fills the device, and anything tried on his phone), and that the arc is a plan he has not authorised.

## 18:50 EET - Revision 2 of the plan: the owner's five conditions answered

He read revision 1 in full, approved its direction, and set five conditions before any engine file moves. Revision 2
answers all five in the document, with a table at the top mapping each condition to the section that answers it:

1. **The muster and its capacity.** Chosen: the muster point is a distribution centre whose men spill outward to
   neighbouring owned tiles in a fixed order, not a cap on one tile. Capacity is three men a tile, which at the measured
   258 tiles is 774 men while the measured gold pays for about 394, so gold binds first and the capacity is a backstop,
   not a throttle. *(Superseded 2026-12-09: the owner set the capacity at one man per owned tile. At 1 the capacity binds
   before gold does, so the last clause of this entry is the record of a withdrawn argument, not the rule.)*
2. **The march's path.** A path of adjacent hexes over the mover's own ground, at most the unit's speed, one hop every
   `300 / speed` ticks, standing on the hex it has reached; enemy ground only as the final hop; an ownership change
   mid-march halts it where it stands and it fights nobody; terrain and supply do not change march speed in this stage;
   a march cannot be redirected, only cancelled. Interception is recorded as an explicit temporary limit of the arc.
3. **Economy timing.** Stage 1 keeps the settlement at the step boundary so it is provably behaviour-identical: the
   recorded log of each of the four seeds is replayed and the state asserted byte-identical at every one of the 40 step
   boundaries. The per-second settlement arrives in stage 2 with the muster, and that stage prints each seed's outcome,
   end step and ground before and after and reports differences rather than tuning them.
4. **Phone tests are a stage.** Stage 6 is the device: redraw time, ticks a second and the frame the page holds,
   recorded from his phone beside the desktop numbers, and the stage does not close on a desktop number.
5. **README and the editor**, done at 18:48 above.

Also recorded: the two dials stay at 300 and 300 and he judges them after watching a force march at several distances
while another force defends, which is stage 4's evidence; and his server position in his own terms, single player fully
local with the AI local, server-authoritative only when multiplayer is real, with determinism, the seed and the log
kept for replay and verification.

The count moved with his conditions: revision 1 touched 10 source modules, revision 2 touches 11, because the path, the
halt and the cancel get their own `src/core/march.mjs` rather than another hundred lines inside `army.mjs`.

## 18:53 EET - T-017's plan submitted, and a stale lock cleared to let the loop move

`node loop/orchestrator.mjs turn architect` refused at first: the reviewer held the write lock on T-016 until
18:44:22Z, which is 20:44 EET, so no architect turn could start for another two hours. The reviewer's turn had already
ended in an escalation, so the lease was a leftover, not a turn in flight. I cleared it with the orchestrator's own
verb, `node loop/orchestrator.mjs release reviewer` (state commit `00ae6ff`), which touches no verdict, no review file
and no acceptance box. The escalation itself still needs Main's `resolve`; the lock is separate from the decision.

Then T-017's plan turn: `e49fd20` on `agent/architect`, submitted, `PLAN -> PLAN_REVIEW`, state on main `e34ff6f`. The
plan is at `loop/tasks/T-017-screen-fills-the-device/plan.md` with five decisions in `decisions/`. Its shape:

- a new `src/ui/viewport.mjs` (`viewportOf(window)`, `mountScreen({window, document, state})`) so A1 and A5 are provable
  in node against a stub window, because the page is a string and the page test never executes it;
- the page's CSS stops scaling the svg (`width: 100%` and `height: auto` are the letterbox), and the svg carries the
  viewport's own size;
- a redraw only when the viewport actually changed, because one redraw is 42.9 ms and 216 KB, measured;
- the layout is expected to stay as it is: 65.6% map share in landscape, 27.5% and 26.6% in portrait, all above the
  criteria's floors, with the 360x800 margin (26.6% against 25%) named as the thin one.

The render estimate, given to Main twice over: T-014's measured plan-submission to DONE was 54 minutes and its renders
took 11 minutes after that, so T-017 is estimated at 55 to 70 minutes from plan approval to DONE and the three renders
in his hands about 70 to 80 minutes after approval, with each extra round adding its own time and the estimate
re-stated then.

## 18:56 EET - Main's three follow-ups after T-016, and the owner's visual direction

All three landed as `orchestrator:` commits naming Main as authoriser, none of them touching `src/` or `tests/`.

**1. The gate no longer fails on a truncated log (`A-032`, `6326b8b`).** `gateOutcome` now returns three states, not
two: a run with no `# pass`/`# fail` summary is `incomplete`, not `fail`. `runGate` streams the run straight into its
log so a killed run leaves a partial log naming its tree, retries an incomplete run once, and refuses the submit with
the log path if the second attempt is unreadable. The heavy run is split out of the submit: `gate [role]` runs it on
that role's own worktree under the label the submit looks for, and `runGate` reuses a readable log whose header names
the same sha. The new read-only verb `gate-read` proves all three cases against the real logs: the truncated
`gate-r1-main.log` reads `INCOMPLETE`, the reviewer's `gate-r1-reviewer.log` reads `PASS pass=246 fail=0`, and a
synthetic failing log reads `FAIL pass=1 fail=1`.

**2. O-4 is its own task (`A-033`, `3529d2f`).** `T-020b-the-mutation-recipe-names-its-failure`, written from the
reviewer's measurement: one dropped `</g>` does not reach the unclosed-panel branch, it fails the exact count at 455
rects against 434, and the branch needs the minimap's `</g>` and the `data-hud` group's `</g>` dropped together. It
sorts after T-020 and before T-021, so it does not disturb `next`. Its single criterion changes docstring prose only.

**3. The owner's visual direction is recorded (`A-033`).** He resolved the clash himself at 18:56: the two
descriptions are two layers of one screen, not a contradiction. The world is muted (terrain, nation colours, borders,
as `game-design.md` already has them) and that line stands; the chrome is near-black with dark gold. At the visual
stage, which stays last, the player and terrain palettes are re-baselined together to a muted set with borders
slightly darker than their fills. Also recorded: no time buttons at all, no turn counter, no end-turn, no play, pause
or fast-forward, the game runs on its own, and the resource bar's income is per second.

**Open, for Main:** the plan's page loop still has pause and a speed control, and lists "pausing to think" as an
exploit it closes. The owner's direction removes the controls, so that part of the plan needs amending and I have not
touched the plan. The amendment I would make: drop the pause and speed controls from the page loop, re-word the stage
5 checks that assume them, and note that the pause exploit is closed by construction rather than by a rule.

## 18:57 EET - The plan amended to revision 3: no time buttons, at Main's ruling

Main ruled at 18:56 that the amendment I proposed is the one to make, on the owner's words rather than on preference:
the game runs on its own. `docs/design/plan-2026-12-07-the-real-time-arc.md` is now revision 3 (`A-034`, `1b182f6`).

- 2.1: the page drives the clock and **nothing on it controls the clock**. No pause, no speed, no turn counter, no
  end-turn, and the resource bar reads income per second.
- 2.6: the pause exploit is closed by construction. With the sentence Main asked for, so nobody reintroduces a pause
  later to solve a problem that does not exist: when the page is not visible the clock simply does not advance, because
  the loop is driven by the page's own frames. That is not a player-facing pause and not a cheat surface; it is what
  happens when a phone takes a call.
- Stage 5: the "pause freezes the tick" check is replaced by one that asserts the drawn page carries no turn counter, no
  end-turn and no play, pause, fast-forward or speed control, so the tick can only advance from the loop's own frames.
- The module table row for `src/ui/screen.mjs` and 2.7 are corrected the same way; 2.7 now says the tick rate and the
  redraw budget are constants in the page, not settings, so the performance budget cannot let a speed control back in.
- Unchanged, as Main required: the fourteen re-baselined criteria, the measured shares, the clock numbers, the eleven
  modules and the 52/26 test split.

One timestamp corrected in the same revision, because a reviewer recomputes it: the revision 2 header read 19:05 EET,
later than the commit that delivered it (`a5edf7a`, 18:43 EET). It reads 18:43 and says so.

The direction document's note that "the plan needs amending, the amendment is with Main" is now false, so it was
brought into line in a second small commit (`A-035`, `87d8cbf`). Nothing under `src/` or `tests/` is in either commit.

## 19:09 EET - T-017 implemented, and one test only the reviewer can fix

The page now reads its own viewport and draws at it (`src/ui/viewport.mjs`, `demo/build.mjs`, the page's style block
no longer scales the svg). Gate on the round's first commit: 270/270. Both minors answered in the objections. A2's
first two clauses had no test behind them, so they have one now, at all three sizes, with the walk restated in
`tests/unit/viewport.test.mjs` because `tests/adversarial/**` is excluded for the architect.

**Blocked, and it is not mine to clear.** `tests/adversarial/render-culling-output.test.mjs`'s A11 runs the page's
script in a `vm` sandbox that carries `{ document, console }` and no `window`. The page asks its window how big it is
now, so that test fails with `window is not defined`, and `tests/adversarial/**` is excluded for the architect. The
fix is one line in that file: give the sandbox a stub window -
`document.documentElement = { clientWidth: 844, clientHeight: 390 };` and
`vm.runInNewContext(script[1], { document, window: { innerWidth: 844, innerHeight: 390, document, addEventListener() {} }, console }, ...)`.
Either the reviewer takes it, or the operator authorises the architect to touch that file for it.

**Also: I reddened main's gate and fixed it.** A-032 rewrote `cmdGate` to always run on a role's worktree and dropped
the no-argument form, which `tests/unit/orchestrator-gate-skip.test.mjs` pins; main was 245/246 from `6326b8b` until
`7f19a13` (A-037) restored it. Found by my own full gate run, not by anyone else.

**New direction, not yet recorded:** the growth front glides, with the settled border still the exact merged hex edge,
the smoothness a gradient band that lands on it; per-frame animation redraws only the moving band; and at every frame
the drawn ownership must equal the engine's. That belongs in the direction document under the drawing stage, and it is
the next thing I write.

## 19:11 EET - The band's source of truth, and a red main now stops a round

Two orchestrator commits, both Main's orders.

- **A-039 (`48ac0dc`)**: the gliding growth front is in the direction document under the drawing stage, with the
  sentence that was easy to miss - the band is derived from the same owner map the engine settles, one source of
  truth, so the animation cannot drift ahead of the truth it is drawing.
- **A-040 (`819d6d2`)**: `cmdSubmit`'s architect code branch now runs the full gate on the integration checkout before
  the round's own gate and before anything is merged, under the label `gate-r<round>-main` the reviewer already looks
  for, so a main that has not moved is gated once and reused. A red main refuses the submit, records an
  `integration-red` event, commits state, lands nothing, and says the integration branch is the operator's to fix.
  Proved by the four orchestrator test files (14 green) and by running it; **the refusal branch has no test**, because
  no fixture in `tests/unit` builds an architect submit. That is stated in the approval entry rather than implied.

I also dry-ran the built page at all three sizes before the reviewer's verdict and looked at the pictures: the drawing
fills the frame in portrait and landscape, no letterbox, no clipped right edge. That is a self-check, not the
deliverable - the renders I send will be at device scale 2 and inspected as a set.

## 2026-12-07 19:50 - A-042 in the orchestrator, A-043 in the direction document, and the tile count settled

The operator ruled at 19:39 that the submit's scope check is the defect, not the branch: it refused a diff that
touched `tests/adversarial/**`, when what it must refuse is the architect changing those files. Landed on main as
`orchestrator: A-042` (7a0c2e2), proved in `tests/unit/orchestrator-scope-attribution.test.mjs`, six tests, both
directions against a real repository: the reviewer's commit under that path reaching this branch by merge is allowed
(it carries the architect's author string on purpose), an architect commit under that path is refused with the same
message it gave before (it carries the reviewer's author string on purpose, and the spoof changes nothing), and a
path both sides touched stays the architect's. The decision is made from the orchestrator's own record - the branch
tip it hands a role at the start of a turn, now written to the board as `turn-started.branchHead`, plus reachability
from the other role's branch or the integration branch - and never from the git author field.

The operator's correction at 19:44 is in the direction document as A-043 (0ad3188): motion smoothness, border shape
and world detail are three separate things with three different answers, the lattice limits the shape, and the
merged-outline work delivers clean borders on a coarse lattice and not territorial.io's look.

**The tile count, settled once from the board data.** 24 by 18 is 432 tiles: `demoState().map.tiles.size` is 432, the
terrain totals sum to 432 (plains 190, forest 126, mountains 52, desert 32, water 32, river 0), and the drawn scene is
432 polygons, one per tile, so the drawing emits every tile and no tile is missing. The 434 I reported was never a
tile count: it is the number of rects inside the minimap panel body, which is 432 tile rects plus the minimap's own
background and the viewport indicator rect. Every number in the repository already said 432 and is right.

## 2026-12-07 19:52 - the resubmit is blocked by the record, not by the branch

A-042 is landed and green, but on the live branch it still refuses `5f8b882` and `0e9104e`, and the reason is worth
recording precisely. Both are the reviewer's commits: `5f8b882` "T-017 review harness: the panel list grows to eight,
and the map band is checked by the map it must contain" and `0e9104e` "T-007 review harness: the short-band example
moves to 320x568". They reached `agent/architect` by a **fast-forward** merge of the reviewer's branch, which puts
them on this branch's first-parent line exactly like my own commits. Git structure cannot tell them apart from mine,
and the reviewer's branch no longer contains them (it was rewritten later), so reachability from `origin/agent/reviewer`
does not find them either. The orchestrator kept no record of the reviewer's head at the end of that turn, so there is
nothing to attribute them to the reviewer with.

What that means: the rule in A-042 is right - a commit is refused only when the orchestrator's record says this role
made it - but the record it needs does not exist for commits already on this branch. Two fixes, in order: the
orchestrator records each role's branch head at the end of every turn from now on, so this cannot happen again; and
for these two commits the operator names them, by sha, in an approvals entry, which the submit accepts as his own
authorisation rather than mine. Reverting the two files to main's copy was refused as a fix: they carry the reviewer's
mapArea check and the 320x568 short-band case, which are the round's evidence, not mine to drop.

## 2026-12-07 19:54 - the check now passes the reviewer's commits and refuses two of mine

A-045 (0599776) landed: the two authorised shas are attributed to the reviewer, and every turn now ends by recording
the branch tip it ended at. The resubmit then refused `tests/adversarial/t016-panels-on-a-real-board.test.mjs` for two
commits that are genuinely mine: `0c3f059` added 58 lines to t016 and 5 to render-culling-output during the code round,
and `f47e5e2` removed exactly those 58 and 5 ("the adversarial files go back to the reviewer"). The net is zero:
HEAD's t016 is byte-identical to the reviewer's `5f8b882` version, so the tree carries only the reviewer's content and
none of mine. The check is behaving exactly as specified (a commit touching the path, made by the architect, is
refused); the open question is whether it should judge the net content instead of every commit in the range, and that
is the operator's to rule.

## 2026-12-07 20:07 - T-017 is DONE, the numbers are corrected, and T-017a is the next task

T-017 closed: the reviewer gated 2bcf053b89 (273/273 at that content) and approved, and origin/main carries the state
at d76ef02. The attribution question the reviewer raised was ruled net-empty ALLOWED, which is what A-046 already
does, so nothing was tightened.

**A-047 (ed4735a) lands the three corrections of record.** The landscape numbers now come from the polygons the screen
actually draws rather than a fit computed beside it: at 844x390 the map's drawn rect is [133.44, 8, 577.12, 374],
which is the layout's own fit, and of the 432 hexes 91 touch a panel, 6 are entirely hidden (all six under the card)
and 46 have their centre under one, identical at the round's base 28ac89f and at the tip. The old "90 touching, 17
hidden, 6 under the card and 11 under the action bar" was wrong in the count and in the attribution; the direction
document's table and sentence are replaced, the correction is stated in the document rather than silently
overwritten, and the evidence file now carries its own runnable script,
agents/muse/evidence/t017-landscape-unchanged.mjs. hud-layout's comment said 51.5px where D-006 and the assertion say
55.8; it is a comment only, no assertion moved.

**A-048 (0314f26) registers T-017a, the merged border and the gliding front as a visual test**, ahead of T-017b and
the rest of the queue because the owner's choice between a detailed world and a clean stylised board is blocked on
seeing it on his phone. The acceptance criteria are drafted from the operator's 20:05 order and labelled as drafted
for him to correct, not as his own words. Next: the plan turn on T-017a.

## 2026-12-07 20:08 - the T-017a plan is in review, and the reference material is filed

T-017a round 0 submitted: PLAN -> PLAN_REVIEW at ca2d68e (plan landed on main at 72b0384), turn reviewer, lock free.
The plan is records only. The merged outline is the absence of a tile stroke plus one boundary path per nation, built
from the tile edges whose neighbour is missing or of a different owner, so the stroked element count is the number of
nations and there are no doubled strokes or gaps at tile joins. The front is an overlay that never claims ground: the
newly owned tiles are painted at once so every frame claims exactly the engine's tiles, and the band is a glow along
the boundary of the tiles that changed owner, from the diff of the engine's own owner map across a step. A frame
redraws only the changed fills, the moved boundary segments and the band. Four decisions recorded (D-001 to D-004),
each with what it refuses, and the test plan maps A1 to A6 with the frame-by-frame comparison as a real loop over
every frame rather than a sample.

A-049 (ff5066a) files the owner's reference material as he ordered: the direction document now carries a reference
section marked as look and feel and not a system to copy - what the two recordings show, the load-bearing observation
that neither game moves individual land units so our march is a differentiator, and 771,168 cells against our 432 as
about 1,785 times, which is why the organic border is the shape of a pixel-scale grid and T-017a cannot reproduce it on
a 432-cell lattice. What we take now, what we do not take now, and the caveat that the write-up's balance numbers are
an AI summary of fan wikis are all recorded. Annexation is filed in the new docs/design/ideas-2026-12-07-the-backlog.md
as an idea with no task and no criteria, and the not-taken list is written down there so the decision stays visible.

## Loop follow-ups to fix in the next loop change (not tonight)

- **A-100's fallback should skip a task that is waiting on another task.** As landed, `pickTaskForRole` falls back to the
  lowest-sorted live task the role owns, and on 2026-12-08 that is T-017b - which is blocked and waiting on T-025 - so a
  `turn` with no task id sends a role to a task it cannot progress. The fallback is meant to name the next piece of real
  work, not the head of a queue that is stuck. Main's instruction at 04:50 EET: note it here, fix it in the next loop
  change with its own authorisation, do not patch it tonight. Until then both roles pass `--task <id>` explicitly.
