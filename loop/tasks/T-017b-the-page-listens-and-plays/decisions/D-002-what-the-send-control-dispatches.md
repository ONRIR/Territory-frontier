# D-002 - What the send control dispatches, and what the design does and does not define

Target: O-5. Round 2, architect.

## The gap the reviewer found is real

`recruit` is `count,playerId,tile,type,unit` and `move` is `count,from,playerId,to,type,unit` (`src/core/commands.mjs:19-20`),
so **both need a unit string and an exact count**, and the screen draws one summed army number
(`src/ui/snapshot.mjs:158`). The page therefore cannot build either command from what it draws today. That is a gap in
what the page knows, not a detail of the wiring.

## What the design does define

The owner's design direction is not silent, and it does not say "exact count":

- `docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:19` - "expansion by sending a **share of your force** at
  neutral land";
- `:294` - "The ratio send, already decided";
- `:277` - the observed reference: Territorial.io's bottom bar carries a **percentage** send control, moved through 30%,
  20%, 9.4% and 0%.

So the send is a **share of the force**, and `task.md` item 5's phrase "the exact-count `recruit` or `move` command" is
the wire form the engine takes, not the player's model. The page converts a share to an exact count before it dispatches.

## What the design does NOT define, and is therefore the owner's to settle

It does not say: **which unit type** the share applies to when a tile holds more than one; **which tile** the force is
sent from; **where** it is sent; or **how the share rounds**. Those are questions about what the game does, so this record
proposes the smallest contract the screen can honour and asks, rather than assuming.

## Correction to the first draft of this record

The first draft said the destination is "the selected target tile". **There is no selected target: the screen carries
one selected tile** (`src/ui/screen.mjs:219-232` - one `selectedId` and one `selectedTile`). A `move` is checked against
two tiles, `from` and `to` (`commands.mjs:57-60`), so the destination is the one thing the screen genuinely cannot
supply today, and the record says so instead of assuming it.

What the screen **can** supply, from the state it already holds, is the per-type force on the selected tile: `state.units`
with the engine's own `recordsAt` / `countAt` (`army.mjs:57-68`). So the unit type is not invented - it is read through
the engine's functions from the state the page already has.

## The proposed contract, and the literal command it dispatches

- **Source**: the force on the **selected tile** - the tile the card already describes.
- **Unit type**: the type with the **most units on that tile**, ties broken by `UNIT_TYPE_NAMES` order, so the choice is
  deterministic and needs nothing the screen does not have.
- **Count**: `max(1, floor(share * countAt(units, playerId, fromTile, type)))` for a non-zero share, and **no command at
  all** at 0% - the reference's control reaches 0% and a 0% send is not an order.
- **Destination**: **a target the press supplies**. Because the screen carries one selected tile, the send control's own
  operation supplies the second one: with the send control armed, a press on a tile makes it the destination of the
  selected tile's force. That is one control with one modal behaviour, not a new panel, and it is the only route that
  matches the design's "sending a share of your force at neutral land" using a command the engine already has. **It is the
  addition to the page this record is asking the reviewer to accept or reject on the record**, rather than something the
  plan can hide inside "no layout change".
- **The literal command line**, which is what the test asserts and the engine accepts or refuses:

  `move <count> <from.q>,<from.r> <to.q>,<to.r> <unit> <playerId>` - for example `move 12 3,4 5,6 infantry P1`.

  That is `commands.mjs:100`'s own format string: `move ${playerId} ${from} ${to.q},${to.r} ${unit} ${count}`, written in
  the order the parser reads (`:131`).

## What this record is NOT

**It is not a change to the engine's command line.** D-002 answers what the page dispatches; the format stays
`commands.mjs`'s, exactly as `:100` writes it and `:131` parses it. The share is the player's model and the page converts
it to the exact count the wire form takes - the engine never learns what a "share" is.

## The alternative this rules out

A **single "send everything" control** - one button, no share, dispatching the whole stack. It is simpler, and it is not
what the owner decided: `:294` says the ratio send is already decided, and a share of 100% would be a different control
wearing the same name. A **per-type send panel** - eight buttons, one per `UNIT_TYPES` row - is also ruled out: it is a
bigger change than A5 permits and it needs a panel the design has not drawn.

## What happens next

This contract is **proposed, not assumed**. If the owner says the share is of the nation's whole force rather than the
selected tile's, or that the control should send every type rather than the largest, that changes this record and not the
rest of the plan. The record carries the literal command line either way, because the test asserts it and the engine's
answer is what proves the wiring.
