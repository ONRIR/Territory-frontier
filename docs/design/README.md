# Design documents

| File | What it is |
|---|---|
| [`game-design.md`](game-design.md) | The project owner's design work, verbatim: a comparison of Territorial.io and OpenFront.io, the hybrid game specification, movement, UI, graphics, technical architecture, and the MVP specification (sections 20-21). Arabic, as he wrote it. |
| [`direction-2026-12-07-the-feel-of-the-two-games.md`](direction-2026-12-07-the-feel-of-the-two-games.md) | The owner's direction of 2026-12-07, relayed by Main: the game belongs to the same family as the two territory-conquest games he named, the systems he listed, and the ruling that the hex grid stays, with its reasons. Not a plan and no code. |
| [`decisions.md`](decisions.md) | Every technical decision taken so far, with its reason, including where this implementation departs from the owner's document and why. |

## How to read the design document

It is a long export, in this order:

| Section | Subject |
|---|---|
| 1-5 | Identity, UI, map and territory, land military, naval |
| 6-12 | Air, economy, diplomacy, technology, AI, game modes, balance |
| 13-19 | Web/mobile, multiplayer architecture, accounts, map editor, roadmap, anti-cheat |
| 20-21 | **The MVP specification and the recommended build order** |

## Build order

The owner's own recommendation (section 21): build the map, the expansion system, the
economy and the combat first, then attach the rest. The board follows that order:

1. **T-001** core territory model: hex map, deterministic generation, ownership, expansion.
2. **T-002** economy core: resources, production, upkeep, taxation from owned territory.
3. **T-003** land combat: unit stacks, attack resolution, terrain modifiers.
4. **T-004** renderer and input: canvas map, pan/zoom, touch and mouse.
5. **T-005** match loop: tick scheduler, victory conditions, AI opponent.

Tasks are added to `loop/tasks/` with a `task.md` and an `acceptance.md`; the loop takes them
from there.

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
