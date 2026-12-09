# D-002 - the occupation fork stays open, and both sides are priced

**Task:** T-022. **Status:** proposed with the plan. **Date:** 2026-12-09.

## The question

Occupation can be built two ways, and the plan cannot choose between them: a client government **keeps** ownership of
its tiles and owes the occupier a share (a relation added; who owns a tile unchanged), or the occupier **owns** the
tiles and the client is a name on the record (a relation added *and* a rule about what the client's name means;
`ownership.transfer`, at `ownership.mjs:74`, already moves a tile and `combat.mjs:120` already uses it).

## The decision

**Neither is chosen here.** Section 5 Q10 puts the fork to the owner, and section 2.3 states what each side costs.
The cost table in section 3 is the cost of the layer's *surface*, which is the same for both answers; what differs is
whether the *meaning* of an owner changes (the second answer) or stays as it is (the first). No new write function is
needed by either.

## Why

- The two answers are not a detail of implementation: the first makes occupation a rule over income and the second
  makes it a change to what a tile's owner means. Every later system that reads an owner - supply, attrition,
  buildings, the AI's growth criterion - reads it differently under each.
- The tree cannot settle it. `createOwnership` returns a `transfer` that a conquest already uses (`combat.mjs:120`);
  there is no relation between owners and no client in the state. Nothing in the design document decides
  it either (it names client governments and annexation as ideas, not as rules).
- Choosing here would be inventing a rule and then pricing it, which is the shape `task.md` rules out: a layer is a
  change to an existing rule or a new one on top of it, and "who owns a tile" is not a rule that can be added on top
  of itself.

## What it costs

Nothing extra to state both. The layer's build plan is written after Q10 is answered.

## What would change my mind

If the owner answers Q10 and Q12 together in a way that makes annexation a third state between owned and unowned, the
fork closes in favour of neither side above and the layer becomes a change to the ownership *model*, not to a rule over
it. That would be priced separately.
