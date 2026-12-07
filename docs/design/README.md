# Design documents

| File | What it is |
|---|---|
| [`game-design.md`](game-design.md) | The project owner's design work, verbatim: a comparison of Territorial.io and OpenFront.io, the hybrid game specification, movement, UI, graphics, technical architecture, and the MVP specification (sections 20-21). Arabic, as he wrote it. |
| [`direction-2026-12-07-the-feel-of-the-two-games.md`](direction-2026-12-07-the-feel-of-the-two-games.md) | The owner's direction of 2026-12-07, relayed by Main: the game belongs to the same family as the two territory-conquest games he named, the systems he listed, and the ruling that the hex grid stays, with its reasons. Not a plan and no code. |
| [`plan-2026-12-07-the-real-time-arc.md`](plan-2026-12-07-the-real-time-arc.md) | **T-021's plan and its counted cost**: how the engine becomes real time, how a share of a force is sent, how ground and income raise men, how a march moves, what it costs and how each stage is tested and rolled back. Revision 2. The owner approved the direction and has not authorised a start; nothing in it is code. |
| [`decisions.md`](decisions.md) | Every technical decision taken so far, with its reason, including where this implementation departs from the owner's document and why. |

## How to read the design document

It is a long export, in this order:

| Section | Subject |
|---|---|
| 1-5 | Identity, UI, map and territory, land military, naval |
| 6-12 | Air, economy, diplomacy, technology, AI, game modes, balance |
| 13-16 | Web and mobile, the multiplayer architecture, accounts and progress, and the maps: the development side makes them and the player chooses among them, with no editor in the game |
| 17-19 | The roadmap, security and stability, and the final shape of the product |
| 20 | **The MVP specification, and how to start** |

## Build order

The owner's own recommendation (section 21): build the map, the expansion system, the
economy and the combat first, then attach the rest. The board followed that order. The task ids in this
list were wrong until 2026-12-07 - they named T-002 to T-005 against work those tasks do not do, and T-005
does not exist - and they now read against `loop/state/board.json`:

1. **T-001** core territory model: hex map, deterministic generation, ownership, expansion.
2. **T-002** hex map renderer: the map drawn, the camera and its culling.
3. **T-003**, **T-004**, **T-006**, **T-007** the screen: HUD, overlays, labels, and the portrait layout.
4. **T-008**, **T-009**, **T-010** the economy: resources, production, upkeep, taxation, buildings, supply.
5. **T-011** the step engine: a command log and a replay.
6. **T-012** land combat: unit stacks, attack resolution, terrain modifiers.
7. **T-013** the AI nation.
8. **T-014** to **T-017** the playable screen, and the screen filling the device.
9. **T-017a** the merged border, as a visual test, and **T-017b** the page listens and plays.
10. **T-018** to **T-024**: siege and attrition, the divergence state, one home for income, the real-time arc,
    naval and air, and the Arabic and English string table, in the order the operator fixed on 2026-12-07.

Tasks are added to `loop/tasks/` with a `task.md` and an `acceptance.md`; the loop takes them
from there.

## Where the plans live

A plan that cannot be found is not a plan. The arc that turns the step engine into a real-time one is planned at
[`plan-2026-12-07-the-real-time-arc.md`](plan-2026-12-07-the-real-time-arc.md), and that file is the canonical copy: it
carries its own counted cost, its stages, its rollback and its demonstration. The Architect's working record points at
it rather than keeping a second copy.

## What "the project is finished" means

Not "the reviewer approved a lot of work". The project is finished when:

- every task on `loop/state/board.json` is `DONE`, with a green gate and a reviewer approval;
- a playable build exists that satisfies section 20 of the design document: a browser,
  horizontal responsive layout, a world map, capturable territories, resources, cities, and
  land, naval and air forces, playable against an AI;
- both languages in the design (Arabic and English) render in the UI;
- it runs on a phone and on a desktop, at the frame budget in section 14.

Nothing short of that is "done", and the loop's completion conditions are per task, so a task
being `DONE` never means the project is.
