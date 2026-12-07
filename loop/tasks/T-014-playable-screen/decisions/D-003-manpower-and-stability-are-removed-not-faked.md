# D-003 - Manpower and stability are removed, not faked

**Date:** 2026-12-07

## The problem

`src/ui/snapshot.mjs` marks two card fields PLACEHOLDER (lines 142 and 144): `manpower` is
`floor(totals.population / 4)` and `stability` is `50 + Math.min(20, floor(totals.tiles / 5))` - quoted here as
the code has it, cap included, because an earlier draft of this decision wrote it as `50 + tiles / 5` and
understated the formula (O-3). Neither is in the model. A3 says no field marked PLACEHOLDER remains and every
number drawn traces to a value in the state. So the fields must go or become real, and no system owns them yet.

## The choice

The card draws, in their place, two values the state has: **the nation's army** (the unit records it owns,
summed) and **its upkeep** (what the economy charges it every step for land, buildings and men). Both come from
`src/core/army.mjs` and `src/core/economy.mjs` through the state the screen was given, and both are numbers a
player needs to decide his next press: an army he cannot pay for is an army that stops him.

## Why not rename the guess

Manpower as `floor(totals.population / 4)` is a formula about population, not about men; stability as
`50 + Math.min(20, floor(totals.tiles / 5))` is a number with no meaning that rises when you conquer, and its
cap at 70 is the only thing that makes it look like a scale. Renaming either would keep a made-up value on the screen
and put a name on it that a reader would trust more than the formula deserves. A value the state does not have
is not printed - the task's own rule - and a renamed guess is a printed value the state does not have.

## What changes in the code, and which test changes with it

The card's four value fields live in three files: `src/ui/snapshot.mjs:138-149` derives them,
`src/ui/layout.mjs:346` lists their ids for the rows, and `src/ui/draw.mjs:193-199` carries the labels and the
formatters. Manpower and stability are replaced by **army** and **upkeep** in all three.

The test that changes is `tests/unit/hud-content.test.mjs` A6, because it calls `buildSnapshot` and `drawHud`
directly and asserts the four fields by id, label and value - no wrapper reaches it. After this change its four
fields are population, income per turn, army and upkeep, and its negative case removes the army value rather
than the stability value. Every other assertion in that test stays as it is.

## The cost, stated

The design document's card has manpower and stability, and this removes them until a system owns them. The
reviewer should weigh that against the alternative; if the owner wants them back, they come back when a
system produces them, not as a derivation in the drawing code.

## What would change this decision

A task that gives the model manpower (a recruitment pool) or stability (a per-nation modifier) would replace
these two fields with the real ones. Nothing in RUN-002 does.
