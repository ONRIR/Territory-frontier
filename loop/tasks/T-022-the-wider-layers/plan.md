# T-022 - the wider layers: the plan, and what each costs

**Task:** `loop/tasks/T-022-the-wider-layers/task.md`, position 2 of the arc, after T-021.
**This document is a plan and a cost.** No layer is built from it until Main has read it and the owner has answered
section 5. Nothing here changes a source file, a test or an acceptance box.

The task asks for three things: each layer placed against what exists, the cost of each in the currency T-021 used,
and the design questions only the owner can answer gathered in one list. Sections 2, 3 and 5 are those three, in that
order. Section 4 is the order they can land in, which the task also asks for.

---

## 0. The one rule a layer has to pass

`task.md` closes with it: *a layer that cannot be described as a change to an existing rule or a new one on top of it
is not ready to plan*. So each layer below is written as **what exists**, **what is new**, and **which existing rule
it changes**. Where a layer turns out to need a new concept rather than a new value, that is named as a question for
the owner in section 5 instead of being invented here.

---

## 1. The baseline, measured today

Counted from the tree at `481acb0`, the integration tip this plan was written against, not remembered:

| what | count | how |
| --- | --- | --- |
| source modules under `src/` | 34 | `find src -name '*.mjs' \| wc -l` |
| lines in `src/core/` (18 modules) | 2,864 | `wc -l src/core/*.mjs \| tail -1` |
| lines in all of `src/` | 6,548 | `find src -name '*.mjs' -exec wc -l {} + \| tail -1` |
| test files | 78 | `find tests -name '*.test.mjs' \| wc -l` |

The surfaces the three layers would sit on, as they are now:

- **The unit table** - `src/core/army.mjs` `UNIT_TYPES`: eight land types (`infantry`, `recon`, `supply`, `engineers`,
  `anti-air`, `artillery`, `tanks`, `special-forces`), each with `cost, attack, defence, speed, range, supply,
  upkeep`. Two of those columns already reach past the adjacent tile: `range` (recon 4, artillery 3) and the
  `bombard` flag `resolveFight` takes. `anti-air` already exists as a **ground** counter with defence 9, so the air
  layer inherits a counter rather than inventing one.
- **The map's terrain** - `src/core/map.mjs` `TERRAINS`: six terrains, `water` among them, with `difficulty 3`,
  `movement 3`, population `[0, 0]` and resource `[0, 3]`. Water yields something and cannot be owned:
  `canExpand` in `src/core/expansion.mjs` refuses it with a named reason ("land expansion cannot take it"). That is the
  seam a naval layer widens.
- **Supply** - `src/core/supply.mjs` `supplyAt` is the single exported entry point; a source tile carries the full
  value and it falls with distance; `combat.mjs` floors and ceilings it at 25 and 100.
- **Combat** - `src/core/combat.mjs` `powerOf({..., role})` is one formula over B (base), T (terrain), S (supply),
  E (experience), with an engineer bonus capped at 30. `resolveFight` takes `from`, `to` and `bombard`.
- **Attrition** - `src/core/attrition.mjs`: `homeOf`, `pocketTiles` (encirclement), `attritionFor`. The pocket is
  already the shape a blockade would use.
- **Ownership** - `src/core/ownership.mjs` exports one constructor, `createOwnership`, whose returned object carries
  `transfer(tile, fromPlayerId, toPlayerId)` (defined at `ownership.mjs:74`, returned at `:127`). A change of owner is
  written by `ownership.transfer`, which `combat.mjs:120` calls after a won fight. There is no relation between owners
  and no client in the state.
- **Commands** - `src/core/commands.mjs` `COMMAND_TYPES`: `expand, build, upgrade, end-step, recruit, move`, each with
  a token cost. The legality set the AI is held to (T-013 A2) is this list.
- **The AI** - `src/core/ai.mjs` `decide`, six rungs spending what the rung above leaves.
- **Two hooks already reserved** - `src/core/buildings.mjs` `BUILDING_TABLE` carries `harbour` ("trade and ships",
  `waits: "T-012's fleets"`) and `airport` ("aircraft operations", `waits: "T-012's aircraft"`). Both are built,
  costed and paying upkeep today with `rate: 0` and `produces: null`: the engine reserved the two anchors and left
  them waiting for exactly these layers.

---

## 2. Each layer, placed

### 2.1 The air layer

**What exists.** `range` and `bombard` (a unit that acts past the adjacent tile); `anti-air` as a ground counter; an
`airport` building that produces nothing and waits for aircraft; supply as one function of a tile.

**What is new.** Air is a **domain**, not a ninth row in a table of land types: an aircraft does not hold ground, so it
cannot be a `UNIT_TYPES` entry with `speed` and `range` meaning what they mean for tanks. The shape the plan proposes
is one additive field on the unit table (`domain: 'land' | 'air' | 'sea'`, defaulting to `land` so all eight existing
rows keep their numbers) plus `src/core/air.mjs` holding the two rules that are new: **basing** (an aircraft is
counted at a tile with an `airport` or it is not counted at all) and **interception** (an air unit in range of a
sortie's path may fight it before it reaches the target).

**Which existing rules change.** Exactly two, and both are named by existing criteria: the power formula gains an
interception term (§ `T-012 A2`), and the fight's order of resolution gains a step before the fight itself
(`T-012 A3`, `A4`). The unit set grows from eight to ten, which is `T-012 A1`'s "eight land types" claim.

**What it does not need.** A new map, a new command type beyond `sortie` (which the plan would add to `COMMAND_TYPES`
with its own token cost), or a change to supply. Air draws supply from its base tile, which `supplyAt` already
answers.

### 2.2 The naval layer

**What exists.** `water` as a terrain with a movement cost and a yield, refused by `canExpand`; `harbour` waiting;
`pocketTiles` as the encirclement shape; `supplyAt` as the single supply entry point; `move` as a command.

**What is new.** `src/core/naval.mjs` holding three rules: **a fleet is a stack on a water tile** (so it reuses
`recordsAt` and the stack model unchanged), **a landing is a fight from water onto an adjacent land tile** (so it
reuses `resolveFight` with a penalty the new module supplies), and **a blockade is a supply rule** - a water tile
held by an enemy adjacent to a coastal source tile cuts or reduces what that source supplies.

**Which existing rules change.** `canExpand` stays as it is (land expansion still cannot take water); a *fleet* takes
water through `move`, not `expand`. `supplyAt` gains the blockade term, which is `T-010 A1`-`A3`. `resolveFight`
gains a role for a landing, which is `T-012 A4`. The attrition rule gains the blockaded pocket, which is `T-018 A5`.

**What it does not need.** A second water terrain (that is Q4 in section 5), a new map generator, or a change to
`economy.mjs`.

### 2.3 Occupation and administration

**What exists.** One owner per tile and nothing between owned and unowned; `taxOf`/`stabilityOf` as the economy's two
levers over gold and stability; `attritionFor` as the rule that punishes a cut-off force; `nationYield`/`nationUpkeep`
as the functions that decide what a nation's tiles are worth.

**What is new.** `src/core/occupation.mjs` holding the relation and its effects. This is the layer where the plan
**cannot** finish without the owner: whether a client government keeps its tiles and owes a share (ownership
unchanged, a relation added) or whether the occupier owns them and the client is a name on the record (ownership
changed, a relation added) is the fork in section 5 Q10. Neither side needs a new write function: `transfer` exists and
a conquest already uses it. The two answers differ in the model, not the surface: the first adds a relation and a share
rule and leaves who owns a tile as it is; the second adds a relation and a rule about whose tiles a client's are, so
every reader of an owner (supply, attrition, buildings, the AI's growth criterion) reads a changed meaning.

**Which existing rules change.** Whichever fork the owner picks, three rules move: the income source list (`T-008
A4`), the tax/stability lever (`T-008 A3`), and the upkeep of buildings in a region whose owner changed (`T-009 A4`).
Resistance would be written as a rule over the machinery that already exists - `attritionFor` for the occupier's
forces, or `stabilityOf` for the region - and the plan states both costs rather than choosing.

**What it does not need.** A new turn structure, a new resource, or a second economy.

### 2.4 The modules each layer touches, counted

| layer | extends | adds | test files importing an extended module |
| --- | --- | --- | --- |
| air | `army.mjs`, `combat.mjs`, `supply.mjs`, `commands.mjs`, `ai.mjs`, `snapshot.mjs`, `screen.mjs` (7) | `air.mjs` (1) | 41 |
| naval | `army.mjs`, `map.mjs`, `supply.mjs`, `combat.mjs`, `expansion.mjs`, `simulation.mjs`, `ai.mjs`, `snapshot.mjs`, `screen.mjs` (9) | `naval.mjs` (1) | 61 |
| occupation | `ownership.mjs`, `economy.mjs`, `attrition.mjs`, `buildings.mjs`, `simulation.mjs`, `ai.mjs`, `snapshot.mjs`, `screen.mjs` (8) | `occupation.mjs` (1) | 58 |

The test-file column is `git grep -l -E '(army|combat|...)' -- tests`: how many test files import at least one module
the layer would touch. It is the number of files a change to that surface can reach, not the number that must change.

---

## 3. The cost, counted today

Every number below is printed by one command, and the raw output is kept beside this plan:

```
node agents/muse/evidence/t022-layers.mjs
```

| what | air | naval | occupation | where it comes from |
| --- | --- | --- | --- | --- |
| source modules added | 1 | 1 | 1 | the module column in §2.4 |
| source modules extended | 7 | 9 | 8 | the extends column in §2.4 |
| test files that import an extended module | 41 | 61 | 58 | the same script, `git grep` over `tests/` |
| existing criteria re-baselined | 5 | 5 | 4 | the list below |
| distinct criteria re-baselined, all layers | 14 of 32 | | | the script's last line |

The 14, with the reason each moves (the script checks each one exists in its `acceptance.md` and exits non-zero if it
does not):

| task | criterion | layer | why it moves |
| --- | --- | --- | --- |
| T-012 | A1 | air | the eight land types and their attributes: air makes the set ten and adds attributes the record does not have |
| T-012 | A2 | air | the power formula P(B,T,S,E): interception is a term that is not terrain, supply or experience |
| T-012 | A3 | air | the supplied, experienced smaller force that wins: air support changes the concrete case it names |
| T-013 | A2 | air | every command the AI issues is legal: a sortie is a command type the legality set does not have |
| T-017b | A2 | air | end turn, build and expand from a press: a sortie from the page is a fourth press |
| T-010 | A1 | naval | the supply value's range and determinism: a blockade makes supply depend on the sea |
| T-010 | A2 | naval | a source tile has full value and the value falls with distance: a blockaded coast loses its source |
| T-010 | A3 | naval | one exported entry point for a tile's supply: it gains the naval term, so the pinned number moves |
| T-012 | A4 | naval | a won fight changes the tile's owner: a landing is a fight that changes an owner from the water |
| T-018 | A5 | naval | siege and attrition: a blockade is the naval form of the same rule |
| T-008 | A3 | occupation | the tax level takes three values and moves income and stability: administration is a second lever over the same numbers |
| T-008 | A4 | occupation | every resource's income has a stated source: a client government's contribution is a new source |
| T-009 | A4 | occupation | every building adds upkeep and an unpaid nation has the stated outcome: a conquered region's buildings become the occupier's |
| T-013 | A4 | occupation | the AI's nation grows over a match: a nation that occupies grows differently |

`T-012 A4` and `T-018 A5` are named under two layers and counted once. The denominator is the 32 criteria in the seven
acceptance files that own them (`T-008` 4, `T-009` 4, `T-010` 3, `T-012` 5, `T-013` 4, `T-017b` 7, `T-018` 5).

**What these counts do not cover.** They do not price the AI's use of a layer (each layer's `ai.mjs` change is one rung
edit, but whether a rung uses a new mechanic well is a build question, not a count), they do not price the UI beyond
the two files named, and they do not price a layer the owner answers differently in section 5. A count is the size of
the surface, not the hours.

---

## 4. The order they can land in

**Naval, then air, then occupation.**

- **Naval first**, because it is the layer with the most of itself already present: water is a terrain with a movement
  cost, `harbour` is built and waiting, and a fleet is a stack that `recordsAt` already understands. Its rule changes
  are the two the engine already has an entry point for (`supplyAt`, `resolveFight`).
- **Air second**, because it needs a new concept (a domain that does not hold ground) and it wants `resolveFight` to
  have been moved once already by naval, so the fight is re-opened once rather than twice.
- **Occupation last**, because it is the only layer that changes what *ownership* means, and both other layers change
  what a fight is. Occupation read against a fight that already knows about the sea and the air is one decision;
  occupation read against today's fight is a decision that would be revisited.

This order is a proposal, not a constraint: each layer is additive at one seam, so any layer can be dropped without
the others, and the owner can reorder them by saying so.

---

## 5. The design questions only the owner can answer

One list, twelve questions, in the order the layers would be built. Each names what it decides, so an answer can be
one line. None of them is a question the tree can answer.

**Air**

1. **Basing or loitering.** Does an aircraft live at a tile with an `airport` and fly a mission that returns, or does
   it occupy a tile like a tank? Basing keeps `supplyAt` and the stack model untouched; loitering needs an air supply
   rule of its own.
2. **Interception, before or during.** Does an interceptor fight the sortie *before* it reaches the target (a step
   added to the fight), or *during* it (a term added to the power formula)? The first is a new step in `resolveFight`;
   the second is one term.
3. **What keeps air from erasing the land game.** `anti-air` already exists as a ground unit with defence 9. Is that
   the counter, or does air also need a cost the ground game does not pay (fuel, upkeep, a mission limit per turn)?
4. **Recon.** `recon` is already a land unit with range 4. Is air recon a new aircraft, or the existing `recon`
   given the air domain?

**Naval**

5. **One water or two.** The map generator has a single `water` terrain. Is the sea one domain, or does the layer
   need coast and open sea as two (which changes map generation, not only a rule)?
6. **How a landing works.** A fight from water onto adjacent land with a penalty, or an embark/disembark step that
   costs a turn and cannot be interrupted? The first reuses `resolveFight`; the second is a new command and a new
   state.
7. **What a blockade does.** Cut the coastal source's supply entirely, or reduce it by a stated amount? This decides
   whether `T-010 A1`-`A3` move a little or a lot.
8. **Sea lanes, against the backlog.** The design document names sea lanes; the backlog of 2026-12-07 refused naval
   *transport* as "a different game". Are sea lanes the water tiles that already exist, or a route the map must
   generate? The two documents disagree and the tree cannot settle it (recorded as D-003).

**Occupation**

9. **What the occupier gets.** A share of the region's yield, all of it, or nothing until it is administered? This is
   the source list in `T-008 A4`.
10. **Who owns the tiles.** Does a client government keep ownership and owe a share (a relation added, the owner of a tile
    unchanged), or does the occupier own the tiles and the client is a name on the record (`transfer` already moves the
    tile, as a conquest does; what is new is a relation and a rule about what the client's name means)? **This is the
    fork in the layer**: the first is a rule over income, the second changes what an owner means to every system that
    reads one. The cost is in the model, not in a missing export.
11. **Resistance, as what.** A rule on the occupier's forces (`attritionFor`), a number on the region (`stabilityOf`),
    or both? The first reuses the attrition machinery, the second the economy's, both is two changes.
12. **Annexation.** The backlog records the idea with no task. Does annexation mean the tiles change owner permanently
    (which `resolveFight` already does), or is it a state between owned and unowned that the engine does not have?

A thirteenth is not the owner's: whether each layer's AI use lands in the same commit as the mechanic or in the next
one is a build decision, argued in D-001.

---

## 6. What this plan does not do

- It does not build a layer, add a unit, add a command, or change a rule. No source file or test is touched by it.
- It does not settle the backlog's refusal of naval transport, or the annexation idea: both are recorded as open in
  D-003 and Q8/Q12.
- It does not plan the drawing of any of it: units on the map are T-023.
- It does not depend on T-021 landing first in code; it depends on it landing first in *decision*, which is the order
  `task.md` states.

---

## 7. The stages, how each is tested, and the rollback

Each layer is one stage, and each stage is two commits: the mechanic, then the AI's use of it (D-001). The tests each
stage owes, in the shape T-028 used:

1. **A rule test** on the new module: the one thing it decides, asserted at its edges (a landing onto water refused, an
   interceptor out of range does nothing, a client government's share rounded the stated way).
2. **A formula test** where a formula moves: `P` computed for a known B, T, S, E with and without the layer's term,
   the number asserted, as `T-012 A2` already does.
3. **An identity test** that the land game is unchanged: with the layer's units absent, every land fight, every
   supply value and every yield equals today's, tile for tile. This is the test that makes the commit revertible and
   is the same shape as `tests/unit/expansion-scan-identity.test.mjs`.
4. **A property test** over generated states where the layer's rule must hold for all of them (a blockaded source
   never supplies more than an unblockaded one; an aircraft is never counted without a base).
5. **A replay test**: a match of the harness's length with the layer's units present runs to an ending inside the step
   limit on the same seeds `T-018` measured, byte-identical twice.

**Rollback.** Each stage is additive at one seam: the `domain` field defaults to `land`, the new module is imported at
one place, the command type is one entry in `COMMAND_TYPES`. Reverting the stage's commits returns the engine to the
state the identity test pins, and the identity test is what proves it. No stage changes `loop/lib/gate-skip.mjs`,
`tests/adversarial/**`, `docs/**` or a protected file.

---

## 8. Acceptance mapping

- **A1** *Each layer is placed against the engine: what is new, what extends an existing module, and the order they
  can land in.* Section 2, one subsection per layer, each with the existing module named and the reserved hook named
  (`harbour`, `airport`, `pocketTiles`, `supplyAt`); §2.4 counts the modules; §4 gives the order and the argument for
  it.
- **A2** *The cost of each in counted numbers, with the command that produced the count.* Section 3, plus
  `agents/muse/evidence/t022-layers.mjs`, whose output is kept in `evidence/` and whose last line states the 14 of 32.
  Every count in the table is printed by that one command; the script exits non-zero if a criterion it names is not in
  the acceptance file it claims.
- **A3** *The design questions gathered in one list.* Section 5: twelve numbered questions, each naming what it
  decides, in the order the layers would be built, with the owner's answers able to be one line each.

---

## 9. What approval means

Approval of this plan means: the placement in section 2 is accepted as the shape of the three layers, the cost in
section 3 is accepted as the size of the work, and the order in section 4 is the order the work would be taken in.
It does not authorise a layer: each layer's own plan and build would still come to Main, and the questions in
section 5 are the owner's to answer before the first one is written.

## Files

- `loop/tasks/T-022-the-wider-layers/plan.md`
- `loop/tasks/T-022-the-wider-layers/decisions/D-001-a-layer-is-a-domain-and-two-commits.md`
- `loop/tasks/T-022-the-wider-layers/decisions/D-002-the-occupation-fork-stays-open.md`
- `loop/tasks/T-022-the-wider-layers/decisions/D-003-the-backlog-and-the-design-document-disagree.md`
- `loop/tasks/T-022-the-wider-layers/decisions/D-004-naval-first-then-air-then-occupation.md`
- `loop/tasks/T-022-the-wider-layers/evidence/t022-layers-output.txt`
- `agents/muse/evidence/t022-layers.mjs`
- `loop/tasks/T-022-the-wider-layers/objections/O-1-ownership-does-export-a-transfer.md`
- `loop/tasks/T-022-the-wider-layers/objections/O-2-the-evidence-output-is-not-in-the-reviewed-tree.md`
