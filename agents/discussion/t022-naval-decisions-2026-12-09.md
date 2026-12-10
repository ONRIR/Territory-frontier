# T-022, the four naval decisions, one at a time

**From:** Muse, Architect. **Date:** 2026-12-09, at Main's order relaying the owner's decision of tonight: the four sea
questions go to him separately, each with the problem it solves, the alternatives, the effect of each choice on the
engine, the resources and the combat, and my recommendation with its reason. No implementation before the design is
adopted.

**The engine as it stands** (read from the tree at `agent/architect` `507ebbb`, not from memory):

- `water` is one terrain: `difficulty 3, movement 3, population [0,0], resource [0,3]` (`src/core/map.mjs:17`).
- `canExpand` refuses water (`expansion.mjs:42`); `move` refuses a water destination - "land units need land"
  (`army.mjs:170`) - so today nothing can stand on the sea.
- `harbour` already exists as a building: cost 50, upkeep 3, produces nothing, and its own row says it "waits: T-012's
  fleets" (`buildings.mjs`).
- Supply is an integer 100 down by 4 a step over the nation's own land, floored at 10, and **water breaks the walk**
  (`supply.mjs`). Its sources are `warehouse`, `rail-station` and `harbour`.
- A fight is `P = B x T x S x E`, exact integers. The terrain factor is 15 a difficulty step: the attacker is
  `100 - 15(d-1)`, the defender `100 + 15(d-1)`, so water (d 3) is 70 against 130. `S` is the supply clamped to 25..100.
- Eight unit types, none of them naval; `move` is limited by the type's `speed`, and an adjacent defended enemy tile is
  a `resolveFight`.

---

## Decision 5 - one water, or coast and open sea

**The problem.** The sea is one terrain today. A naval layer can treat all of it as one domain, or it can distinguish
the water beside land from the open sea, and that distinction lives in the map generator, not only in a rule.

**The alternatives.**
- **A. One water.** Nothing in the generator changes. Fleets move on any water tile; a landing is possible wherever
  water touches land.
- **B. Two terrains.** A new `coast` terrain beside `water`: a classification band in `classify()`, a row in
  `TERRAINS`, a movement cost, a yield, and every map test that counts terrains or pins a generated map re-baselined.
- **C. One terrain, a derived predicate.** No new terrain and no generator change; `naval.mjs` computes
  `isCoastal(tile)` - a water tile adjacent to land - and the rules that need the distinction read it.

**The effect.** A: no change to the engine, to the water yield (0 to 3 a tile), or to any fight. B: a generator change,
a new terrain in every map fixture, and a rules surface (where may a fleet end, where may a landing start) that has to be
kept consistent with the generator; the water yield splits into two rows. C: no generator change and no saved map moves;
one predicate, and the rules that use it are the same rules B would need.

**My recommendation: C, with B left open.** C gives the distinction where a rule needs it without touching the bytes of a
generated map or re-baselining the map tests, and if the owner later wants the sea to *look* two kinds, B can be added
under the same rules without rewriting them. A is simpler still, but it makes "the open sea" unexpressible, and the
design document asks for sea lanes, which usually means a distinction of exactly this kind.

---

## Decision 6 - how a landing works

**The problem.** No unit can be on water today, so the layer first needs a fleet, and then needs to say what happens when
a fleet puts troops ashore.

**The alternatives.**
- **A. A fight from water onto adjacent land, with a penalty.** Reuses `resolveFight`: the landing attacker's `P` gains a
  fifth factor below 100. One new command at most; no new unit state.
- **B. An embark/disembark step that costs a turn and cannot be interrupted.** A new command, a per-unit "at sea" state,
  a turn phase that reads it, and every AI and test path that walks `recordsAt` learns the new state.

**The effect.** A: one penalty constant and one rule test; the fleet itself is a unit type with `domain: 'sea'` (the plan's
additive field, default `land`, so the other eight types are untouched); the AI needs no new planning, only a legal-move
check. B: a new state that has to be serialised, tested and taught to the AI, and a rule that a player can be caught
mid-crossing, which is a different game feel; the fight itself would be unchanged.

**My recommendation: A, with the penalty stated as a number in the plan (I would propose 85, i.e. a landing attacker
fights at 85% of what the same force would have ashore, and the number is a proposal, not a measurement).** A reuses the
one fight the engine already has, which is what keeps the layer additive at one seam; B's drama is real but it is a second
task, and it can be added on top of A without undoing it.

---

## Decision 7 - what a blockade does

**The problem.** A blockade is a supply rule: an enemy fleet on water beside a coastal source tile changes what that
source feeds. The question is how much.

**The alternatives.**
- **A. Cut the coastal source entirely.** The blockaded harbour contributes nothing while the fleet is there.
- **B. Reduce it by a stated amount.** The source keeps feeding, less: for example 40 points off the value it gives, with
  the usual floor of 10 still applying.

**The effect.** Supply runs 100 down to 10; a fight's `S` clamps supply to 25..100. A: every tile fed only by that
harbour falls to the floor of 10, so its fights sit at the combat floor of 25 - one ship can take a whole coast to the
bottom of the scale with no counterplay except sinking it. B: a constant subtraction, so the same coast loses 40 points
and the tiles nearest the source stay well above the floor; T-010's three criteria move by one stated constant, which is
easy to test and easy to explain to a player. In both cases the walk is unchanged and water still breaks it.

**My recommendation: B, 40 points, floored at 10.** A full cut is the stronger rule and the simpler one to write, but it
turns a single enemy fleet into a switch that drops a coast to the combat floor, and the owner's brief asks for the sea to
matter, not to decide a war by itself. A is one constant away if he wants it: the same code with the subtraction equal to
the source's whole value.

---

## Decision 8 - sea lanes

**The problem.** The design document names sea lanes; the backlog of 2026-12-07 refused naval *transport* as "a different
game" (recorded as D-003). The two documents disagree and the tree cannot settle it.

**The alternatives.**
- **A. Sea lanes are the water tiles that already exist.** A fleet's route is water; nothing is generated.
- **B. Sea lanes are routes the map must generate.** A new generator output, a route graph, and every map test and map
  fixture re-baselined.

**The effect.** A: no new data and no generator change; movement over water is ordinary hex movement at the water cost of
3, and the eight unit speeds do the rest. B: a generator change plus a graph that has to stay consistent with the terrain
it crosses, and a rule for what happens when a lane is blockaded - which is decision 7 again, on a second surface. Neither
choice alone gives *transport*: carrying an army across the sea is the thing the backlog refused, and it stays refused
until the owner says otherwise.

**My recommendation: A now.** It needs no new data, it is consistent with the backlog's refusal of transport, and it
leaves the question the owner actually has to answer - does the sea carry armies, or only fight on them - where it belongs.
If he wants lanes as a drawn feature rather than a rule, that is B and it is its own task.

---

## What happens next

None of the four is built. When the owner answers, the answers go into `decisions/` as D-00x and the naval stage is
planned against them; the plan's section 2.2 already says the layer is additive at one seam, so each answer changes the
size of the first commit rather than the shape of the work.
