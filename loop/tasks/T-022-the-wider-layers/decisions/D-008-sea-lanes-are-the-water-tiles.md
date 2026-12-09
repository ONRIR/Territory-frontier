# D-008 - sea lanes are the water tiles that already exist

**Task:** T-022. **Status:** adopted on the owner's decision of 2026-12-09 (relayed by Main), answering Q8. **Date:** 2026-12-09.

## The question

The design document names sea lanes; the backlog of 2026-12-07 refused naval *transport* as "a different game". Are sea
lanes the water tiles that already exist, or a route the map must generate?

## The decision

**Sea lanes are the water tiles that already exist.** A fleet's route is water, movement over it is ordinary hex movement
at the water cost of 3, and nothing is generated. **Armies do not cross the sea:** there is no transport.

## Why

- It needs no new data and no generator change, so nothing in the map fixtures or the geometry study moves.
- It is consistent with the backlog's refusal of transport, which is the document that had the owner's agreement behind
  it; the design document's "sea lanes" reads as a description of the sea's role, not a demand for a generated route.
- A generated route without transport is decoration: it would cost a generator change and a route graph to produce
  something that only decides where a fleet may sail, which the water already decides.

## What it costs

Nothing beyond the naval layer itself.

## What the owner reserved

**He reserved this one.** If he later wants armies carried across water, that is transport, it is a different game in the
backlog's own words, and it is a new task with its own design. If he wants lanes drawn as a feature rather than a rule,
that is a generated route and it is the same new task.

## What would change my mind

Transport. The moment an army can cross water, lanes stop being "where the water is" and become a capacity, a route, or
both, and the map has to say where they are.

**Amended 2026-12-09:** no sea transport, and no land captured from the sea. A fleet attacks and blockades the coast and
does not take the tile (see D-006's amendment); the lanes are the water tiles the map already has.
