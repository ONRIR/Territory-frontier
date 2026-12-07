# D-007 - The map-control predicate, which the owner's rule assigns to this task

**Decision.** `src/core/simulation.mjs` exports one more function beside `step`:

```
mapController({ map, ownership }) -> playerId | null
```

It answers the owner's win condition - "does one nation own every tile that has an owner" - by returning
the nation that owns every owned tile, or `null` when no single nation does. It reads the map and the
ownership and writes nothing.

**Where the rule comes from.** `docs/design/decisions.md` D-004 is the owner's own rule, given in his
message on 2026-12-07 and relayed by Main: a match has no fixed time, it ends when one player or team
controls the whole map or by a peace vote. The same decision says the engine has to be able to answer
that question at any step and that **T-011's step engine owns the check**; T-008's D-005 revision 3
repeats the assignment. So the predicate is this task's, and T-012's conquest, T-013's AI and T-014's
screen read it from here rather than each writing its own.

**Why derived and not stored.** The answer is a function of the tiles, which the ownership already
holds; a stored flag could disagree with them the moment a tile changes hands, and it would have to be
maintained by every path that claims or transfers a tile. It is computed on demand, like the yield and
the supply value, and it appears in neither the state nor the byte form (D-001) - which also means A4
and every byte comparison from T-001 to T-010 are untouched by it.

**The edge cases, decided:**

- **No tile has an owner at all** - `null`. The predicate is vacuously true for every nation in that
  case, and answering with a nation would be a winner chosen by nothing. A match always starts with
  every nation holding its start tile (D-001), so this is a state no real match is in, and the answer is
  still defined rather than undefined.
- **One nation owns every owned tile** - that nation, even with unowned land left. That is the owner's
  wording: every tile *that has an owner*. A map is never fully owned in practice (water is unownable,
  and expansion takes land), so requiring every tile would make the predicate unreachable.
- **Two or more nations own tiles** - `null`, whatever the proportions.

**Read this before you decide a match is over - T-012's conquest, T-013's AI, T-014's screen.** Because
the predicate is the owner's exactly, a match with one nation reads as controlled from tick 0: that nation
owns every owned tile the moment it owns one. So a caller that ends a match on `mapController(...) !== null`
must also know how many nations the match has, and must not end a one-nation match. His rule is about a
nation taking the map from another, not about a match that never had one. The end-of-match commands - a
surrender, a peace vote - land with T-014's screen and are not modelled here; this predicate is the check
they will call, and it is the only place a "does one nation hold everything" question is answered.

**The consequence, stated rather than hidden.** A one-nation match answers with that nation from tick 0,
because it owns every owned tile the moment it owns one. That is the predicate the owner asked for, not a
bug, and it means a caller deciding "the match is over" must also know how many nations the match has.
What *ends* a match - the command, the screen, the surrender and the peace vote - is not this task's; the
owner's decision says those commands land with the screen that offers them.

**What it is not.** Not a score, not a percentage of the map, not a leaderboard. A caller that wants "how
much of the map does each nation hold" computes that from the ownership, which already answers it.
