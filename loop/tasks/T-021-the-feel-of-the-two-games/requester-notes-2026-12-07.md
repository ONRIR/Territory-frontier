# T-021 requester notes, 2026-12-07

Records the requirements the requester (Main) set for T-021's plan, after the owner read and agreed to the ruling on
the grid. The plan answers these in this order; they do not replace `acceptance.md`, which is the checklist.

## The owner's written agreement, relayed by Main at 18:32 EET

- **Hex stays**, for the reasons already in `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md`, with
  one addition from him: it is **not final forever** - if the movement tests turn up a fundamental problem, he will
  reopen it.
- **The order is approved** as registered: the real-time core first, the visual layer last.
- His words on the point of the work: it is not to change the shape of the code, it is that moving an army,
  attacking and expanding must feel like the same family as the two games he named.

## The seven questions the plan must answer, in this order

Each with the counted cost where it applies.

1. How the current engine becomes real-time without breaking the hex systems.
2. How army and resource growth is computed per second.
3. How sending 25, 50, 75 and 100 percent of a force works.
4. How units move between hex tiles.
5. How opposing forces interact when they meet.
6. How speed exploits and tampering with the maths are prevented.
7. How the game stays performant on a phone.

## Two rulings that go in the plan itself

**Server-authoritative maths.** The owner wants it for a future multiplayer, and that collides with the standing
decision that the page opens from a phone's file manager with no server at all (D-006). The plan records the
collision as an **open decision with both sides named**. It does not resolve it by introducing a server, and it
does not resolve it by pretending the question is not there. Main's position, recorded: today the game is single
player against the AI, so there is nothing to build now, and the server decision is the owner's when multiplayer is
actually on the table.

**Cheat prevention.** In single player, tampering with the maths cheats only the player doing it, and the plan says
so plainly in its answer to question 6. The real weight goes on what we already have and what makes any future
authoritative version possible: deterministic simulation, a seeded RNG, and a replayable command log.

## Priority

T-017 first, always. This plan is drafted in the gap after T-017's plan is approved and before T-017's code starts,
or after T-017 lands if there is no gap, and it comes to Main before any `src/` file moves.

## Added at 18:37 EET: what else the document must carry, in his words

On top of the seven questions, the document carries:

1. **The current files the change touches**, named.
2. **The existing systems that must be preserved** - the ones that must still work when the change lands.
3. **How each stage is tested.**
4. **The rollback plan** if something breaks.
5. **The risk, and the phone-performance estimate.**
6. **A clear separation of what runs locally today from what would need a server later.**

## His four questions, which the document has to survive

He will read it critically and asked: are the calculations sane; is the movement actually implementable; will it
really give the feel of the two games; and are there decisions in it that would force us to rebuild the engine
later. The plan answers all four in its own words, and the last one is why the plan names its irreversible choices.

## His hard condition, restated

No engine edit and no file rewrite before the document is reviewed and approved by him. `demo/index.html` stays the
primary run-and-test build for the whole of development.

