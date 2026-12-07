# T-007 - Portrait composition: the leaderboard's height, and the bands the map leaves

**Requester:** the orchestrator operator, on the owner's instruction. It is the one thing left open
from T-003 (the reviewer's finding O-8), split out at the operator's direction so it does not ride
in T-004.
**Depends on:** T-003 (the layout and the chrome) and T-002 (the camera that fits the map).

## Goal

Make the portrait screen look composed rather than reserved: a leaderboard that is as tall as the
rows it draws instead of 30% of the screen with two nations in it, and bands the map's contain-fit
leaves either filled with chrome or explained in a decision file.

## Where this comes from

T-003's O-8, in the reviewer's words: in portrait the leaderboard reserves the mockup's 30% height
and, with two nations, leaves about 179 pixels of blank panel, and the chrome does not use the
bands the map's contain-fit leaves. The reviewer also said, correctly, that cropping the map is a
camera decision and belongs to T-002's owner. This task takes the part that is the HUD's: how tall
the leaderboard is, and what sits in the bands.

## In scope

1. **The leaderboard's height in portrait**: as tall as its title and its rows need, with the
   minimum T-003 already declares as the floor, and never taller than the rows require. The
   landscape panel keeps the mockup's share, because A2 of T-003 is measured against the mockup.
2. **The bands**: the map is fitted with `fitViewport`/`fitCamera`, so at 390x844 it leaves a band
   above and below (and possibly at the sides). Every band that is large enough to hold a panel
   either has chrome in it, or the decision file states why it is empty. Which panels move into
   the bands, and how the panels that stay over the map are arranged, is a layout decision and is
   recorded in a decision file.
3. **Tests** that prove every acceptance criterion, including that nothing about the camera moved.

## Out of scope

- Any change to `src/core/`, to `src/render/` (the camera, the scene, the fit) or to the landscape
  composition T-003 settled.
- Cropping, zooming, letterboxing the map, or any change to how the map is fitted: that is the
  camera's, and this task may not touch it.
- New panels, new labels, new data, interaction, and artwork of any kind.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: the same viewport and snapshot still produce a byte-identical SVG.
- The map rectangle at 390x844 is whatever T-002's `fitViewport` returns, unchanged.

## Definition of done

`loop/tasks/T-007-portrait-hud/acceptance.md`, every box ticked, a green gate on `main`, and a
reviewer approval that cites the tests it ran.

## Why this id

Registered as T-005 and renumbered to T-007 at the operator's direction on 2026-12-07, so that
T-006-label-overlap - a one-line fix to the label placement this task's tests would otherwise
encode - runs first. The loop works the lowest task id that is not done, so the order is the id.
Nothing else about the task changed.
