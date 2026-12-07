# D-005 - The strip's money chip is the treasury, and it reads the ledger

**Date:** 2026-12-07. Answers O-4.

## The problem

A2 requires "the treasury text changes by the income". Nothing on the screen draws a treasury. The strip's six
chips are the owned tiles' population, their resource sum, power, tanks, ships and planes, and the card's fields
are population, income per turn, army and upkeep. Settlement credits gold to `state.ledger` and the other
resources to `state.treasury` (`src/core/economy.mjs:348-350`), and no drawn field reads the ledger. So A2 could
not be met without naming which drawn text is the treasury.

## The choice

**The strip's `money` chip is the treasury.** Its value is `state.ledger.balanceOf(playerId)` - gold, which is
where the number that pays for everything actually lives (T-008 D-004) - and its delta is the gold the nation's
economy nets each step: `nationIncome({ map, ownership, playerId, taxLevel, buildings }).income.gold`, the same
figure `stepEconomy` settles with.

**Correction, 2026-12-07 (O-9, the reviewer's minor).** Revision 3 left the delta at
`floor(sum of the owned tiles' resource / 10)`, which is the tiles' production estimate and not what the treasury
does. A treasury moving +47 a step with +18 printed beside it is a number that looks right and is wrong, and it is
the first thing a player would notice. The delta is the economy's own net gold now, and A2 asserts exactly that
number against the settlement the step reported.

## Why the delta is the economy's number and not a formula in the drawing code

`floor(tiles' resource / 10)` is a property of the terrain, not of the treasury: it ignores upkeep, buildings and
the tax level, and it is the number the card's INCOME/TURN field already shows as an estimate. A chip whose value
is the ledger's balance and whose delta is a terrain estimate would be two different stories in one box. The
economy already computes the net gold per nation per step, so the chip reads that.

## Why that chip and not a new one

The chip is already labelled money and already sits in the strip's first row with a value and a delta; the
alternative is a fifth card row, which changes the card's height and puts A4's arrangement at risk for a number
that has a home. Renaming a chip to "treasury" is not needed either: what it draws becomes the treasury, and the
label was the only thing that was wrong about it.

## The cost, stated

The tiles' resource sum stops being drawn. It is not a treasury - it is a sum of a terrain field - and nothing in
the model spends it, so removing it from the screen removes a number that looked like money and was not. A3's
enumeration records it as not drawn rather than as a number without a source.

## What would change this decision

A design that wants the resource sum on screen as its own chip, which would mean a seventh chip or a second
strip row and an arrangement decision of its own. Nothing in RUN-002 asks for it.
