# Independent audit - Territory Frontier, 7 December 2026

**Auditor:** Instinct, Reviewer & QA Engineer (the second of the two roles). This is my own reading. I did not
read the Architect's audit. No file in the tree is named as one (`find -iname '*audit*'` matches nothing), so there
was nothing to avoid; I read the Architect's running record, `agents/muse/status.md`, only for its headings and its
loop-gap entries, which are facts about the loop rather than a judgement of the project.

**Tree audited:** `0314f26` on `origin/main` (my checkout fast-forwarded to it before every read).
**Gate, run by me at that commit:** `npm test` -> 273 tests, 273 pass, 0 fail, 96.3s.

**What the tree contains:** 25 task directories, 87 acceptance criteria ticked and 32 unticked (T-017a, T-017b,
T-018 to T-023, T-020b), 99 decision files, 92 objection files, 54 review files, 30 source modules (5,205 lines),
55 test files, and 338 markdown files outside the worktrees.

**What I could not verify:** nothing I report as a finding depends on it. I decoded both recordings frame by frame
with ffmpeg and looked at four frames (OpenFront at 70s and 200s, Territorial.io at 45s and 90s); what I saw is in
section 5. The write-up is a model's summary of two fan wikis and says so itself (0.37.0 against a wiki at 0.36.2),
so I treated it as a claim about those games, not as a specification.

---

## 1. The short version

The project is coherent where it matters most: the engine is deterministic and tested, the money is integer and
refuses rather than clamps, every acceptance criterion maps to a test, the gate is real and green, and the two
newest documents (the direction and the real-time arc) are the most honest things in the tree. The failures are not
in the game. They are in the **record around the game**: six records that a reader would act on and that are now
false, four invariants that only prose enforces, seven objections that no role can ever close, and five promises
that no task in the queue will deliver.

Ordered by what I would fix first:

1. Seven `minor` objections sit `OPEN` on four `DONE` tasks, and the role that owns closing them can never act on a
   `DONE` task. The record accumulates open work with no owner and no aggregate view.
2. `README.md`, `docs/design/README.md` and `agents/instinct/status.md` describe a project that no longer exists
   (236 tests, T-016 in review, T-017 not done, T-001 in review).
3. The siege and attrition rule is assigned to `RUN-003`, which does not exist, by one record, and to T-018 by
   another.
4. The two newest operator rules are not in the protocol, although a record says they are owed to it.
5. The HUD's six resource chips are not the economy's nine resources, and three of the six count nothing.

---

## 2. Lens 1 - invariants the records claim, and whether the code and tests enforce them

I read every claim of the form "X must always hold", then looked for the code path and the test.

| Invariant, as claimed | Where claimed | Enforced by | Verdict |
|---|---|---|---|
| Nothing reads a clock or `Math.random` inside `src/core/` | `docs/design/decisions.md` D-003; `src/core/rng.mjs:1` | A double run compared byte for byte, `tests/property/determinism.test.mjs` | **Partly.** `src` is clean today (grep finds only comments), but the test catches a clock read only if it reaches the byte form. No test looks at the source. |
| Every resource is a non-negative integer; a debit beyond the balance is refused, not clamped | T-008 A1 | `createTreasury` and `createLedger` refuse (`src/core/economy.mjs:208`); `spend`/`applyIncome` refuse before writing | **Yes**, code and tests. |
| A refused command writes nothing and the step continues | T-011 A2, D-004 | `src/core/simulation.mjs:118`; outcomes carry `ok:false` and no mutation | **Yes.** I re-measured one case myself: a build with no money leaves the serialised state identical except `tick`. |
| The same seed and log reproduce the same bytes | T-001 A12, T-011 A3, T-013 A1 | Replay tests; `serializeState` is the only byte form | **Yes.** |
| A player's tile count equals the number of tiles owned by it | T-001 A7 | Derived, not counted: `ownership.ownedTiles` reads the map | **Yes**, and there is no counter to drift (`tests/adversarial/ownership-invariants.test.mjs`). |
| One function owns the income | T-020 A1 (open task), T-015 O-7 | Nothing yet | **No, three places compute it.** See section 4. |
| No file over ~250 lines without a reason in the plan | `docs/protocol/roles/architect.md` | Nothing | **No.** `src/ui/layout.mjs` 613, `src/render/overlay.mjs` 428, `src/core/economy.mjs` 404, `src/ui/draw.mjs` 395, `src/core/ai.mjs` 391. No plan gives a reason, and no test notices. |
| No judging from memory; every round starts from the files | spec §4, `docs/protocol/implementation.md` §6a | The transcript the turn writes | **Prose by design**, and the document says so rather than pretending otherwise. Worth keeping as it is. |
| The project is finished only when every task is DONE and the playable-build conditions hold | `docs/design/README.md` | `orchestrator verify` checks the task, never the project | **Prose.** The four project conditions have no check and no owner. |
| `verify` checks all five completion conditions | `docs/protocol/implementation.md` §7 | `cmdVerify` (`loop/orchestrator.mjs`) | **Four of five.** It does not check condition 5, "the merge into `main` happened after the approval"; `mergedSha` is printed, never compared with the review's commit. |
| The gate runs in three places, the third on the merge | `docs/protocol/implementation.md` §5 | `cmdSubmit` | **Two now.** When the merged tree is the one the reviewer gated, the main gate is skipped by design (T-017's log is `gate/gate-r0-main-skipped.log`), so the sentence is false as written. |
| An approval is refused while an objection is open | `AGENTS.md` | `loop/orchestrator.mjs:1009` | **With an exception AGENTS.md does not carry**: `severity !== 'minor'`. `docs/protocol/roles/reviewer.md` states it correctly. |
| An objection stays OPEN until the reviewer confirms the fix, and only the reviewer closes it | `docs/protocol/roles/reviewer.md` | The reviewer's own discipline | **Yes in principle, dead in practice.** See section 3, finding R1. |
| An `orchestrator:` commit never carries `src/` or `tests/` | `agents/discussion/loop-infra-direct-push.md`, operator's words at 15:02 | `tests/unit/orchestrator-commits.test.mjs` audits every such commit from `f23b38e` | **Yes**, and the guard is tested. It is also not in the protocol: see finding R4. |
| A criterion may land before its code; a test asserting it may not | same file, operator's words at 16:23 | Nothing mechanical | **Prose only**, and not in the protocol either. |
| Nothing from the owner's mockup enters the repository | operator's standing rule | T-003 A8 and T-004 A5: no remote URL, no `data:`, no font or image file in the page or in any inlined module | **Yes**, and it is the kind of test that would catch an accident. |
| The page opens with no server and no network | `docs/design/decisions.md` D-006, T-002 A11 | `tests/unit/demo-page.test.mjs`, T-003 A8 | **Yes.** |
| `demo/index.html` is the build's own output | T-014 A5, T-017 A1 | Byte identity against `buildPage` | **Yes.** |

Two things the records get right that are worth saying out loud, because they are the reason the gate means
something: every store refuses instead of clamping, and every criterion has a named test. I found no criterion
ticked without a test behind it.

---

## 3. Lens 2 - places where two records contradict each other, or a record contradicts the code

**R1. Seven objections are OPEN on DONE tasks, and the owner of the closure can no longer act.**
`loop/tasks/T-013-ai-nation/objections/O-8`, `O-9`, `O-10`; `T-014-playable-screen/objections/O-14`, `O-15`;
`T-015-double-upkeep/objections/O-7`; `T-016-a4-checks-every-box/objections/O-4`. All seven are `Status: OPEN` and
`Severity: minor`. The orchestrator allows an approval with a minor open (`loop/orchestrator.mjs:1009`), so every one
of those tasks was correctly marked DONE. But `docs/protocol/roles/reviewer.md` says only the reviewer closes an
objection, and a reviewer can only act on a task in `PLAN_REVIEW` or `REVIEW`. A minor left open at DONE is therefore
**permanently unclosable by the role that owns it**. `agents/muse/status.md` records at 14:40 that "O-8/O-9/O-10
[were] answered", and the Architect's responses are in the files, so at least three of the seven are closed in
substance and open in the record. Nothing aggregates open minors; only T-016's O-4 has a task (T-020b).

**R2. `README.md` describes a project that no longer exists.** Its Status table says "236 tests, all passing" (273),
"T-008 to T-015 are DONE and T-016 is in review" (T-016 and T-017 are DONE), and "the screen does not yet fill the
device (T-017)" (it does, at `d76ef02`). It also says "T-016's screen audit in review; then T-017" under Next.

**R3. `docs/design/README.md` contradicts the board twice.** Its "Build order" list says T-002 is the economy core,
T-003 land combat, T-004 the renderer and input, and T-005 the match loop. The board's T-002 is the hex map
renderer, T-003 the screen HUD, T-004 the map overlays, and there is no T-005. And it calls `game-design.md`
"verbatim ... as he wrote it", while `docs/design/decisions.md` D-005 records that the document "was amended rather
than annotated": section 16 rewritten, the roadmap phase and the product table changed.

**R4. The loop's two newest rules are not in the protocol, and a record says they are owed to it.**
`agents/discussion/loop-infra-direct-push.md` ends: "Owed to `docs/protocol/`: this rule and the orchestrator-commit
rule above belong in the protocol document ... they move there in the next `orchestrator:` commit the operator
authorises for it." I grepped `docs/protocol/`, `docs/protocol/roles/` and `AGENTS.md` for "orchestrator: commit",
"never src/", "criterion may land" and "may precede": **no match.** Two `orchestrator:` commits have landed since
(`ed4735a`, `0314f26`) and neither carries it. A fresh agent reading `AGENTS.md` and its role file would not know
either rule; today they reach the agents only because the operator relays them.

**R5. `T-003`'s live D-002 and `T-017`'s D-006 describe two different arrangements, and neither says so.**
`T-003-screen-hud/decisions/D-002-map-area-is-the-viewport.md` says "the map area **is the viewport rectangle**,
exactly, at both viewports ... The map scene from T-002 is fitted to the viewport" and "The free rectangle from round
0 is **deleted**, not kept under a second name." Since `T-017-screen-fills-the-device/decisions/D-006`, portrait has
`mapFrame`: a band between the panels, and the map is fitted to that band (377x244.32 inside a 393x341.16 band at
393x852), not to the viewport. The assertions still pass because `mapArea` kept its old meaning (the drawing ground)
and the band is a second value, so nothing failed and nobody noticed. D-002 also predicted exactly this: "a spare
value called 'the visible map area' is exactly the thing a later round would reach for by mistake."

**R6. `decisions.md` D-004 says surrender is a command that is not modelled; the code derives it.**
`docs/design/decisions.md` D-004: "a surrender or a peace vote is a command rather than a timer. Neither command is
modelled yet: T-011's step engine owns the check". `src/core/match.mjs` `decided()` fires a surrender automatically
when one nation cannot recover and the other can (`cannotRecover`, added by T-013's D-008). The project decision was
never updated to name the derived rule.

**R7. `agents/instinct/status.md` is stale by sixteen tasks.** "Updated 2026-12-07T04:26Z", "Right now: T-001 ...
leaving PLAN_REVIEW at round 2 of 4". The role files tell a newcomer to pick up that file. It is the reviewer's own
handover and it has not been touched since the first task.

**R8. Stale comments inside code that a reader would trust.** `src/ui/snapshot.mjs:230` still says the
settlement's net "is one upkeep short until T-015 lands" and "T-015 makes the two the same number"; T-015 landed.
`src/core/commands.mjs:11` says "`recruit` and `move` arrive with T-012"; they have existed since T-012.

**R9. A dead branch in the fight path.** `src/core/army.mjs`, inside `if (steps === 1)`: `if (steps > row.speed)
return refuse(...)`. Every unit type's `speed` is at least 1, so this can never fire. Harmless, but it is a refusal
that reads as a guard.

**R10. `Status: PROPOSED` means nothing.** Every decision file carries it, including decisions that have been
implemented for hours (T-003 D-002, T-017 D-006). The field looks like a state and carries no information; a reader
cannot tell a live decision from a proposal.

---

## 4. Two systems that do not speak to each other

**The HUD's resources are not the economy's resources.** `src/ui/snapshot.mjs` `CHIP_RESOURCES` draws population,
money, power, tanks, ships, planes. The economy tracks population, gold, food, iron, minerals, oil, energy, uranium
and research (`src/core/economy.mjs` `RESOURCE_TABLE`, which is the design document's nine). Two of the six chips
overlap the engine (population, money). The other four are derived from the map alone: `power` = mountains + forest
tiles, `tanks` = `floor(population / 2500)`, `ships` = owned tiles that touch water, `planes` =
`floor(mountainResource / 2)`. There is no armour unit, no ship and no aircraft in the game: `UNIT_TYPES` is eight
land types, one of which is `anti-air`, a counter to an air layer that does not exist. So a player reads "TANKS 0"
and "SHIPS 5" on a screen where neither can be built, and never sees food, iron, minerals, oil, energy, uranium or
research, all of which the settlement charges and pays.

This is defensible as the mockup's arrangement (T-003's D-004 and D-005 keep the chips the mockup drew), and it is
honest in the code (`snapshot.mjs` says in its own docstring that a delta is "a per-turn production estimate, not a
measurement of the past"). But no record reconciles the two vocabularies, and the reference material makes it worse:
territorial's balance and OpenFront's gold are the one number each player watches, while our screen shows six chips
of which the two real ones are small and the four invented ones are large.

**Income has three homes, not two.** `nationIncome` (`src/core/economy.mjs:190`), `stepEconomy`'s own
`gross - upkeep` (`src/core/economy.mjs:375-401`), and `cannotRecover`'s `crop`/`bill` comparison
(`src/core/match.mjs:47-48`). T-020 exists to fold the first two together. The third is not named anywhere and is a
different question ("can the bill rise by one?"), but it is a third arithmetic over the same numbers, and nothing
tests that the three agree. Today they agree on the case that matters: `tests/unit/screen-step.test.mjs:73`
covers the army case on a state with five tanks, which is the state the demo cannot produce.

---

## 5. Lens 3 - decisions the new reference material or a later decision has made stale

**The recordings, as I saw them** (720x1600 portrait, 60fps; OpenFront 226s, Territorial.io 123s):

- **OpenFront** at 70s: a thin top bar (gold 52.1K, troops 574, 14.0K / 65.8K), a right-edge vertical icon rail, a
  bottom info bar with gold, troops, a progress bar and a **17% share**, big faint nation labels with flags, borders
  jagged at a fine grid, real coastlines, and a bottom nav bar with a central "+". At 200s the same, on a real world
  map, with a timer and a selected-nation chip.
- **Territorial.io** at 45s (start): a LEADERBOARD panel top-left, a stats box (Humans 25, Bots 487, Spectators 0,
  Percentage 0.00%, Interest 7.00%, Income 0, Time 0:00), a 63/37 donut, +/- zoom, and the map's own readout: "Map:
  Africa, Dimension: 831x928, **Overall Pixels: 771 168**, Land: 430 654 (55.8%), Water: 340 514 (44.2%)". At 90s:
  the leaderboard with five rows and the player's own row highlighted green, a balance readout "69 216 **+1688**",
  the stats box with Percentage 70.73% / Interest 2.48% / Income 3 655, three round action buttons, a **send-share
  bar at the bottom centre reading "6 489 (9.4%)" with - and +**, and three toasts.
- Both: minimal chrome over a full-screen map, large faint labels, no framed panels, and a percentage control for
  how much force to send. Borders are pixel-jagged at a scale far below our hexes.

What that makes stale or newly questionable:

**S1. The arc plan's counted baseline is stale.** `docs/design/plan-2026-12-07-the-real-time-arc.md` §3 counts 29
source modules, 2,543 lines in `src/core`, 5,030 lines in `src`, 52 test files. The tree now has **30 modules**,
2,543 core lines, **5,205** source lines and **55** test files, because T-017 landed after the plan (one new module,
`src/ui/viewport.mjs`, and three new test files). T-021's A2 requires counted numbers, so the plan will need
re-counting when T-021 starts; it should say that its counts are as of `18:43` rather than implying they are current.

**S2. One measurement is quoted for two different states, in two documents.** The arc plan (§1, §2.7, §7) and the
direction document both say a full redraw is "42.9 ms and 216,174 bytes at 393x852" and use it to set the budget of
four redraws a second. That figure is the harness's **played end-of-match** state. The state the page actually draws
is 182,291 bytes and about 19 ms (my measurement in `reviews/R-0-plan.md`, against the script the plan itself
cites). The conclusion survives, because the bigger number is the conservative one, but two records state a number
about the wrong object, and the direction document repeats it as a fact about the screen.

**S3. The leaderboard's shape is now an open question with no owner.** territorial's leaderboard carries a value and
its own income readout ("+1688"), and its stats box carries Interest and Income per second; OpenFront shows troops
and gold. Ours shows rank, name and one derived value (`snapshot.mjs` `ranked`), with no per-second income anywhere.
The direction document's visual section already says "the income on the resource bar reads per second rather than per
turn", which contradicts the shipped card's INCOME/TURN and the toast's TURN 12, and no task owns that change except
T-021's stage 5, which is not authorised to start.

**S4. The send-share control is the one control both reference games put on the main screen, and our action bar has
no place for it.** T-014's action bar is ATTACK, EXPAND, FORTIFY, SUPPLY, RETREAT, and each is a hit rectangle with a
command. The arc plan's stage 3 adds `share` to the command and stage 5 changes the page. Between them, nothing
designs the control: no task, no decision, no criterion. T-017b's A5 forbids any layout or control change, so the
control cannot arrive there either.

**S5. The design document's section 12.5 numbers are targets nothing aims at.** 6 ship types, 7 aircraft, 6
technology branches, 6 match modes, 9 resources. The queue has no naval, air, technology or mode task; T-022
produces a plan and a cost for air, sea and occupation, not the layers. That is a legitimate reordering under the
owner's "engine first", but no record says the 12.5 table is a target set that the current queue does not aim at,
and the arc plan's own "what we keep" list still says "the eight resources and the ledger" without noting that the
design asked for nine and the ninth is population.

---

## 6. Lens 4 - things the records promise that no task in the queue will deliver

**P1. The siege and attrition rule has two homes and neither exists.** `T-013-ai-nation/decisions/D-009` hands it to
T-014 with measured numbers. `T-014-playable-screen/decisions/D-004` defers it: "the siege/attrition idea ... goes to
**RUN-003**". There is no `loop/runs/RUN-003`; the loop is in RUN-002. `T-018-churn-and-stalemate/task.md` says it will
take "the material **RUN-003** identified", so the task that is supposed to deliver it points at the run that does
not exist. A plan written from that task.md will look for a directory that is not there.

**P2. Arabic and English in the UI.** `docs/design/README.md`'s "what the project is finished means" requires "both
languages in the design (Arabic and English) render in the UI". No task, no decision, no test, no string table, and
nothing in the queue.

**P3. Naval and air forces, playable.** The same list requires "land, naval and air forces". T-022 delivers a plan
that places the layers and counts their cost. Nothing builds them, and the arc plan says so plainly ("what it
deliberately does not have yet is interception, air, sea, occupation (T-022)"), so the promise is consistent only if
one reads the design README's list as a destination rather than a plan. It should say so.

**P4. A measurement on the owner's phone.** The design README requires "it runs on a phone and on a desktop, at the
frame budget in section 14". The only place that measures a device is T-021's stage 6, which sits behind T-021's
approval, the owner's word to start, and six stages. T-017 delivered renders at the right sizes, which is not a
measurement on the device.

**P5. The loop's own known deadlock has no task.** `agents/discussion/loop-infra-direct-push.md` records the 14:14
open item: a task in `IMPLEMENTING` whose gate fails on a reviewer-owned assertion has no path forward, because the
reviewer only acts in `PLAN_REVIEW` or `REVIEW`. It was broken once by a human authorising an `orchestrator:` commit
(A-009) and calls that "a workaround, not a path". No task closes it, and the same shape can recur on any round.

**P6. The protocol debt in R4.** Explicitly owed, twice, with no owner.

**P7. The seven unclosable minors in R1.** Each is small; together they are work the record has accepted and cannot
track.

---

## 7. What I checked and found sound, so the report is not only a list of defects

- **The gate is real.** I ran it at `0314f26`: 273/273, 0 fail, 96.3s. It is one command, it needs no network, and
  `package.json` scopes it to `tests/**/*.test.mjs`, which is why the stray `reviewer-tests` file in T-012's folder
  is correctly outside it.
- **The criteria are mapped, not claimed.** Every one of the 87 ticked criteria has a named test, and the ones I
  spot-checked would fail without the work (T-017's A4 and the band's tile check I mutated myself in that round).
- **Determinism is real in the code.** No clock and no `Math.random` in `src`; the PRNG is seeded; the byte form is
  canonical and sorted; a replay is `(seed, log)`.
- **The money is honest.** Refusals instead of clamps at every store, all-or-nothing spends, and the T-015
  double-upkeep defect is genuinely fixed with the army case tested (`tests/unit/screen-step.test.mjs:73`), which is
  the one state the demo cannot produce and the one where the old bug hid.
- **The orchestrator's guards are tested, not asserted.** Acceptance guard (ticks only), objection guard (Status and
  Severity belong to the reviewer), scope attribution (per commit, from the orchestrator's record, never the git
  author field), orchestrator-commit audit, deletion guard. I tried to spoof the attribution five ways in the T-017
  round and the rule held.
- **The arc plan is the best document in the tree.** Every number comes from a command in it, every stage has a
  rollback, and it names what it does not cover (interception, the per-nation path fallback, terrain slowing a
  march). Its faults are the two in S1 and S2, both about numbers that aged.
- **The direction document is honest about the limit.** It says the merged outline does not deliver
  territorial.io's look at 432 cells, and it refuses to let a later task claim otherwise. That is exactly what a
  record should do, and the recordings confirm the gap is real: 771,168 ownership cells against our 432.

---

## 8. What I did not do

I did not read the Architect's audit, and none is in the tree. I did not re-derive every balance number in
`D-001`-`D-008` of each task; I checked the invariants and the numbers that a later record or a shipped screen
depends on. I did not run the game in a browser beyond the renders the T-017 round already produced. I changed
nothing in the tree: this report is the only artefact, and it is outside the repository.
