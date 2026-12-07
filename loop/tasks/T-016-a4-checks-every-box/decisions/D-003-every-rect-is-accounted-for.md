# D-003 - Every rect in the file is accounted for

**Date:** 2026-12-07.

## The choice

The arrangement test accounts for every `<rect>` the screen emits, and asserts the identity. Each rect is exactly
one of:

1. **inside a panel's body** - checked against that panel's rectangle, transform-aware;
2. **a hit rectangle** - checked as it is today, against the panel it names and against the screen;
3. **a full-screen background** - `x=0 y=0` and the viewport's width and height, counted (2 today);
4. **an overlay name plate** - drawn inside the overlay group, counted (4 today: the overlay's two name
   plates and their two nation swatches).

The identity `bodies + hits + backgrounds + plates == the file's rect count` is asserted at both viewports. Today
that is 467 + 20 + 2 + 4 = 493.

## Why this side

The criterion is "every `<rect>` inside a panel's body is checked against that panel's rectangle", and on its own
that is satisfied by a test that checks the rects it happens to find. The reviewer's probe walked 1034 boxes and
found the drawing sound, so the risk here is not a wrong box: it is a box nobody looks at. An identity is the
difference between "everything I found was fine" and "there is nothing I did not find". O-14 is exactly the case
where the second sentence was false while the first was true.

The allowlist is named and counted rather than pattern-matched, so it cannot grow quietly: a new rect outside
every panel fails the identity, and the person who added it decides whether it belongs to a panel or to the
allowlist - and the count changes in the same commit either way.

## What it costs

A future chrome element drawn outside a panel group (a badge floating over the map, say) fails this file until it
is named. That is one deliberate line in the test per element, and it is the price of the guard: the alternative
is the class of element that no test checks, which is where the minimap's 434 rects and the strip's nine
backgrounds sat until now.

## The counts, and where they come from

Measured on the bytes `demoScreen({ state: demoState(), viewport })` returns at 390x844 and 844x390, identical at
both viewports: 493 rects in total; bodies of 10 (strip), 3 (leaderboard), 7 (card), 6 (actionBar), 6 (rail), 434
(minimap) and 1 (toast); 20 hit rects; 2 full-screen backgrounds; 4 overlay plates. The leaderboard's 3 and the
minimap's 434 are derived in the test rather than typed: `1 + nations` and `data-shapes + 2` (the scene's 432
shapes, the panel's own background and its frame).
