# Audit, 7 December 2026: the records against the code

Commissioned by the owner through Main at 20:10 EET on 2026-12-07: re-read the records and the code and say how the
work proceeds. No code and no existing record was changed in this pass; this file is the only write.

**Coverage, stated so it can be checked.** 344 `.md` files exist outside `node_modules` and the worktrees. Opened in
this pass: every one of them was listed and read for rule statements; read in full were the six design and protocol
documents (`docs/design/README.md`, `decisions.md`, `direction-2026-12-07-the-feel-of-the-two-games.md`,
`plan-2026-12-07-the-real-time-arc.md`, `ideas-2026-12-07-the-backlog.md`, `docs/protocol/*.md`), `README.md`,
`AGENTS.md`, and all 103 decision files under `loop/tasks/*/decisions/`. The 2,946-line owner document
`docs/design/game-design.md` (Arabic, the owner's own) was read in the sections the records cite, not end to end. The
objection, review, gate and status files (roughly 200 of the 344) were searched for statements of rule and decision
rather than read line by line; that is the main limit of this pass and it is the first thing to extend.
**Could not open: none.** The two recordings could not be decoded in this environment; section 1 relies on A-049 and
Main's frame reading for them, and says so where it does.

## 1. INVARIANTS

The rules the records say must hold. Each line is the rule, where it is stated, and whether the code keeps it.

| # | Rule | Stated at | Code |
|---|---|---|---|
| I1 | The map is immutable after generation; ownership is a separate structure | `loop/tasks/T-001-territory-core/decisions/D-002-immutable-map.md:1` | `src/core/map.mjs` writes tiles only in generation; `src/core/ownership.mjs` holds owners |
| I2 | No clock and no `Math.random` anywhere in `src/core/`; every generator takes a seed | `docs/design/decisions.md` D-003 | kept: `src/core/rng.mjs:1`, `src/core/ai.mjs:5`, `src/core/match.mjs:8`, and no occurrence in `src/core/` |
| I3 | The ledger is the only structure that holds money | `loop/tasks/T-001-territory-core/decisions/D-005-ledger.md:1` | gold is the ledger's; `src/core/economy.mjs:61-89` puts the other seven resources in the treasury and returns `'treasury'` as their owner |
| I4 | One money, and one home for every resource | `loop/tasks/T-008-economy/decisions/D-003-one-money.md:1` | `src/core/economy.mjs:204-237`, with a refusal that names the wrong store (`:215`) |
| I5 | A start tile is set once, and the guards behind expansion hold | `loop/tasks/T-001-territory-core/decisions/D-008-set-once-and-guards.md:1` | `src/core/expansion.mjs`, `src/core/ownership.mjs` |
| I6 | Settlement happens once per nation per step, on the end-step command | `loop/tasks/T-011-step-engine/decisions/D-003-settlement.md:1` | `src/core/simulation.mjs:81-99`, refusal at `:82` |
| I7 | A refused command writes nothing and the step continues | `loop/tasks/T-011-step-engine/decisions/D-004-refusals.md:1` | `src/core/simulation.mjs:51-124` |
| I8 | A nation never goes bankrupt: the settlement invariant and the army cap | `loop/tasks/T-013-ai-nation/decisions/D-006-never-bankrupt.md:1` | `src/core/ai.mjs:238-283`, `src/core/army.mjs:127` |
| I9 | The supply value is an integer percentage, 10 to 100, from one entry point | `loop/tasks/T-010-supply/decisions/D-001-the-value.md:1`, `D-003-one-entry-point.md:1` | `src/core/supply.mjs` |
| I10 | Every mark is our own path data and every colour our own palette; nothing is imported | `loop/tasks/T-003-screen-hud/decisions/D-006-our-own-marks.md:1`, `loop/tasks/T-004-map-overlays/decisions/D-006-marks-are-our-own.md:1` | `src/render/palette.mjs`, `src/render/overlay-svg.mjs`; no dependency in `package.json` |
| I11 | Text is drawn with `textLength`, so a label cannot overflow its box | `loop/tasks/T-003-screen-hud/decisions/D-001-text-with-textlength.md:1` | `src/ui/draw.mjs:58`, `src/render/overlay-svg.mjs:45` |
| I12 | The page draws through one exported function, and the test calls the same one | `loop/tasks/T-003-screen-hud/decisions/D-010-the-page-is-a-function-call.md:1` | `src/ui/screen.mjs:235-248` |
| I13 | Every rect in the file is accounted for, and a transform the walk cannot read is a failure | `loop/tasks/T-016-a4-checks-every-box/decisions/D-003-every-rect-is-accounted-for.md:1`, `D-001-the-body-is-found-by-depth.md:1` | enforced by `tests/unit/screen-arrangement.test.mjs` |
| I14 | A player must never see ground that is not his painted as his | `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:151` | today the fill is the owner map itself (`src/render/scene.mjs:47-60`); the animation does not exist yet |
| I15 | The band is derived from the same owner map the engine settles; no second copy of the ownership | `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:160-162`, A-039 | nothing to keep yet; T-017a's D-003 states the same rule for the implementation |
| I16 | A frame that cannot pass the truth test is wrong, not the test | `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:160` | T-017a's A3 is written that way |
| I17 | The merged-outline work cannot reproduce territorial.io's shape on a 432-cell lattice, and no record may claim it will | `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:288-289` | a claim rule; the T-017a plan and task say it |
| I18 | No cell-count change, no re-scale, the engine's ownership unit unchanged | `loop/state/approvals.json` A-044, `loop/tasks/T-017a-the-merged-border-visual-test/task.md` | 432 cells everywhere; no re-scale in the tree |
| I19 | The turn counter, the end-turn control and every time control stay in the page until the visual stage | `loop/tasks/T-017a-the-merged-border-visual-test/task.md` (rules), A-044 | `src/ui/draw.mjs` still draws TURN and the chevrons |
| I20 | The palette is the owner's decision, still open | `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md` (known items), `loop/tasks/T-021-the-feel-of-the-two-games/task.md` | `src/render/palette.mjs` unchanged |
| I21 | An orchestrator commit carries no `src/` or `tests/` unless an approvals entry names those exact paths | `tests/unit/orchestrator-commits.test.mjs:1-20` | audited over real history by that test |
| I22 | The submit's scope check is per commit and per agent, from the orchestrator's own record, never the git author field, and judged by what survives at the tip | A-042, A-045, A-046 | `loop/lib/scope-attribution.mjs`, `loop/orchestrator.mjs` `roundAttribution` |
| I23 | The map fills the viewport and the panels float over it; panels are opaque | `loop/tasks/T-003-screen-hud/decisions/D-002-map-area-is-the-viewport.md:1` | true in landscape; **not true in portrait since T-017** (see S2) |

## 2. CONTRADICTIONS

### C1. `src/ui/snapshot.mjs` contradicts itself about manpower and stability

`src/ui/snapshot.mjs:9` still says two fields on the nation card, manpower and stability, are **PLACEHOLDER**. The
same file at `:143-144` records that T-014's D-003 removed both, and that neither was in the model. The second is
right: the card draws neither. The header comment is stale and should go. Record: `loop/tasks/T-014-playable-screen/
decisions/D-003-manpower-and-stability-are-removed-not-faked.md:1`.

### C2. Stability is a real quantity in one record and absent from the model in another

`loop/tasks/T-008-economy/decisions/D-002-the-tax-levels-and-stability.md:1` says stability is a real quantity.
`src/core/economy.mjs:66-104` computes one (`stabilityOf`, with a base and per-level deltas), and the module header at
`:3` says the tax level trades income against stability. But T-014's D-003 removed stability from the card and said it
was never in the model, and nothing in the state stores it. So the engine computes a number that no state holds, no
step uses and no screen shows. Which is right: stability was designed as a real quantity and never got a home; the
honest fix is either to give it a store and a use in the step, or to delete `stabilityOf` and correct D-002 to say the
tax level trades income only.

### C3. "An owned tile is never taken" is contradicted by land combat, and the earlier record is not marked

`loop/tasks/T-001-territory-core/decisions/D-007-owned-tiles-and-boundaries.md:1` states that an owned tile is never
taken. `loop/tasks/T-012-land-combat/decisions/D-006-resolution-loss-and-capture.md:1` resolves fights into capture,
and `src/core/combat.mjs:118-143` reports `captured`. D-007 was about expansion, and combat is later and narrower in
scope, so combat is right. D-007 carries no supersession line, which is how a reader arrives at the flat contradiction.

### C4. The drawing stage is named T-023 in the direction document and carried by T-017a in the board

`docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:134` says the drawing stage "must be its own task with
its own tests and its own rollback" and `:167-170` assigns the band, the per-frame ownership test and the cost to
T-023. `loop/tasks/T-023-drawing-on-the-map/task.md` is about arrows, fronts and custom marks, and carries none of
that. The border and band work is now T-017a (`loop/tasks/T-017a-the-merged-border-visual-test/task.md`, A-048). One
of the two has to move: either T-023's task.md takes the drawing-stage scope the direction gives it, or the direction
points at T-017a. T-017a is right for now, because the owner's look decision is blocked on it and T-023 sits last.

### C5. The page has no per-frame mechanism, and T-017a's A3 and A4 require one

`src/ui/screen.mjs:235-248` builds one SVG string per call, and T-017's D-003
(`loop/tasks/T-017-screen-fills-the-device/decisions/D-003-a-redraw-only-when-the-viewport-changed.md:1`) makes a
redraw happen only when the viewport changes. T-017a's plan asks for a frame that redraws the changed fills, the moved
boundary and the band, and A3 asks for a comparison at every frame. Nothing in the page animates today. This is not a
defect in either record; it is an ordering fact the audit found: **T-017a's implementation depends on the page being
able to animate, which is T-017b's work** (`loop/tasks/T-017b-the-page-listens-and-plays/task.md`). See section 4.

### C6. A step is defined as 30 seconds of real time, and the engine has no time unit at all

`loop/tasks/T-008-economy/decisions/D-005-the-match-length-and-what-it-implies.md:34` fixes a step at 30 seconds of
real time and a typical match at 16 to 20 steps, and the T-021 plan relies on it as a measurement
(`docs/design/plan-2026-12-07-the-real-time-arc.md:56`). The engine has no notion of seconds: there is no constant for
it in `src/core/`, a step is simply the set of commands that arrives, and nothing converts ticks to wall time. Every
real-time number in the plan is therefore measured against a unit the code cannot name. The real-time stage needs the
definition in one place the code reads, and the audit's view is that it belongs in the step engine's contract rather
than in an economy decision.

### C7. Two records disagree on what the map area is, and both are live in the tree

`loop/tasks/T-003-screen-hud/decisions/D-002-map-area-is-the-free-rectangle.md` (SUPERSEDED, kept as history) and
`D-002-map-area-is-the-viewport.md` (PROPOSED) share an id. The second says the free rectangle is "deleted, not kept
under a second name". T-017's D-006 then builds a `mapArea` panel from the fitted rect in portrait, which is the free
rectangle under a third name. Both are defensible - the map band is a panel, and the criterion now counts it - but the
two D-002s and T-017's D-006 should say so in one place. See S2.

## 3. SUPERSEDED

- **S1.** `loop/tasks/T-003-screen-hud/decisions/D-002-map-area-is-the-free-rectangle.md` - superseded by the viewport
  reading in the same folder. Marked correctly in the file.
- **S2.** `loop/tasks/T-003-screen-hud/decisions/D-002-map-area-is-the-viewport.md` - still true in landscape, no longer
  true in portrait, where T-017's D-006 (`loop/tasks/T-017-screen-fills-the-device/decisions/D-006-...md:1`) puts the
  map in a framed band and A-040 approved it. The file does not say so.
- **S3.** `loop/tasks/T-001-territory-core/decisions/D-007-owned-tiles-and-boundaries.md` - the "never taken" half is
  superseded by T-012's D-006 capture. Unmarked (C3).
- **S4.** `docs/design/game-design.md` sections 11 and 12.5 on match length - superseded by the owner's own rule
  recorded in `docs/design/decisions.md` D-004.
- **S5.** The direction document's earlier claim that border smoothness is a rendering job and the cell count need not
  grow - corrected in the document itself by A-043 and A-044, and the correction is stated rather than overwritten.
- **S6.** The T-017 landscape numbers (90 touching, 17 hidden) - corrected by A-047 to 91 touching, 6 entirely hidden,
  46 centre-covered, from the polygons the screen draws.
- **S7.** T-008's D-002 "stability as a real quantity" - superseded in effect by T-014's D-003, and left unimplemented
  (C2).
- **S8.** The reference material's balance numbers (80% land for a win, the terrain cost table, "since update 36") - an
  AI summary of fan wikis, recorded in the direction document as unusable without the source.

## 4. ORDER

Given the owner's priority - movement, combat and expansion first, economy later, colours last - and what the code
actually needs:

1. **T-017b, the page listens and plays.** First, and before T-017a's implementation rather than after it. The audit's
   C5 is the reason: the page draws one static SVG per viewport change, and both the growth front and the merged
   border's per-frame redraw need a page that can draw a frame. It is also the task that makes the game playable with
   a finger, which is the owner's own first priority.
2. **T-017a, the merged border and the gliding front, as a visual test.** Second, because it is the picture the
   owner's decision is blocked on, and because it is the only way to answer "does 432 read as a board or as a
   lattice". It is a test, not the accepted solution, and it changes no cell count.
3. **T-019 and T-020, the engine's integrity.** A state that can show a divergence, and one function that owns the
   income. Both are cheap now and expensive after the real-time rules land: every later stage measures itself against
   the engine's own reports, and a second income path would make those measurements lie.
4. **T-021, the three rules of the feel: real time, the ratio send, growth with territory.** The heart of the owner's
   direction, and the plan already carries its counted cost.
5. **T-018, churn and stalemate.** A balance rule that only means something once forces move in real time.
6. **T-022, the wider layers** (naval, air, the rest of the systems he listed), after the land game is real time.
7. **T-023, drawing marks on the map.** The owner's own order puts the player's marks after the systems, and C4 has to
   be settled first so that the drawing stage's scope sits in one task.
8. **Colours and the palette last**, as the owner set: every render until then is labelled with the palette it has.

Nothing from the reference material joins this order. Annexation is an idea in
`docs/design/ideas-2026-12-07-the-backlog.md`; the gold economy, cities, ports, trade, naval transport, nuclear and
SAM, alliances and diplomacy are recorded there as not taken, and they are a different game at several times the
scope.
