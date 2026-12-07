# D-006 - Resolution, loss, capture, ties and bombardment

Status: decided. Rev 1, 2026-12-07.

## Context

A4 requires a won fight to change the owner, the loser's units to go as the record states, and a lost
fight to change no ownership. The task says capture moves ownership on a win. Nothing in the document
prices the casualties, and section 12.2 says defences are strong but can be out-planned.

## Decision

`resolve` compares `P_attacker > P_defender`.

- **Where survivors stand.** A winning attacker's surviving records stand on the tile it captured - the
  moved group occupies it and the rest of its stack stays on the tile it attacked from; a losing
  attacker's survivors never leave the tile they attacked from; a defender's survivors stay on the tile
  they held, whether it held or fell (on a fall there are none).
- **Attacker wins** (strictly): each surviving record on each side keeps
  `floor(count x P_own / (P_own + P_other))` units. The loser's records that reach 0 are removed; on a
  range-1 win the loser's records on the contested tile are removed entirely and the tile's owner becomes
  the attacker. On a win at range greater than 1 the tile's owner does **not** change: it is a
  bombardment, the losses stand, and the tile is not taken by gunfire.
- **Defender wins or ties** (`P_a <= P_d`): the attacker's records keep their survivor count by the same
  formula and stay on the tile they attacked from - they never appear on the contested tile, which is the
  defender's - the defender's records keep theirs, and ownership does not change.
- **The winner gains experience**: every surviving record of the winning side gets +25 points (D-005).
- **Order**: P is computed for both sides from the state before any write; losses are computed for both;
  only then is the state mutated, in one pass, ordered by player, tile, type and points so the result
  cannot depend on record order.

## Why

- **A strict win, so a tie is a defender's hold.** Section 12.2 wants strong defences; a tie going to the
  attacker would make every stalemate a capture.
- **The survivor formula is proportional, so a rout is a rout and a close fight is a bloodbath.** Six
  attacking a lone defender at 10x power loses nothing; two equal forces each lose half. That is the
  property that makes "supplied and experienced" worth paying for in blood, not just in the ledger.
- **The loser's units on a captured tile are removed, not captured.** Nothing in the document says a
  capture yields units, and handing the winner the loser's army would snowball exactly the way section
  12.4's dynamic balance warns about. The record states this so a later task can decide otherwise.
- **Bombardment without capture.** Range is an attribute in the table and would be dead weight if it
  only ever meant "attacks from further away on the same tile". Making long range a way to hurt without
  taking is what artillery's role in 4.1 describes, and it keeps the capture rule honest: only units that
  can walk in take ground.
- **No ownership change on a loss.** A4 asserts it, and it follows from the attacker being the only party
  whose write could move an owner.

## Consequences

`resolve` returns a new state and a report `{attackerWon, attackerLosses, defenderLosses, captured,
pointsGained}`. The step engine applies it only through `move`, which is where the range is known.
