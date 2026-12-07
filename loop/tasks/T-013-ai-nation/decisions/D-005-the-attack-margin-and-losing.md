# D-005 - The attack margin, the ground a losing nation holds, and why it does not surrender

Status: decided. Rev 1, 2026-12-07.

## Context

Section 4.2: numerical superiority alone should not always win. T-012's D-002 makes a fight a product
of four integer factors and compares the two products, so the AI can know the odds before it commits,
and T-012's D-006 resolves the loss. The requester's question is what the AI does when it is losing,
because an opponent that only expands does not end anything.

## Decision

**The margin.** The AI attacks where `P_attack >= 1.5 x P_defend`, computed with the engine's own power
function from the real units, the real terrain and the real supply. Not 1.0, because an even fight
destroys the winner's army as well and the next fight is then lost; not 2.0, because waiting for double
power means the enemy chooses where the fight happens. 1.5 is the smallest margin that leaves the
winner with an army, and it is a decision a test can falsify by showing a 1.5 attack that leaves the
attacker unable to hold the tile.

One exception: when the enemy holds five tiles or fewer, the margin drops to 0. A nation that is nearly
gone cannot be waited out, and the last tiles are the ones a cautious policy never takes.

**Losing.** Losing is fewer tiles and less income, counted every step.

- Stop buying expensive land; buy men instead. A nation behind on land cannot win the land race and can
  still take tiles off the leader.
- Mass on the highest terrain it owns near the enemy. Mountains are 145 defence against 55 attack
  (T-012's D-003): the one place a smaller army wins, which is the document's own rule that numbers are
  not enough.
- Attack only at the margin, so it never trades a stack for nothing.
- Put engineers on the tile it is holding: ten defence each, capped at thirty, the cheapest defence in
  the game.
- Keep settling, and never spend into a settlement it cannot pay (D-006).

**It does not surrender.** This build has no surrender command: T-011's D-007 puts the end-of-match
screen and the surrender path in T-014, and T-013 may not add a rule. So the losing AI's job is to deny
the map: hold terrain, make the leader pay for every tile, and keep enough income that the match is
decided by a fight rather than by a freeze. That is also what makes the harness's decision predicate
honest, since a frozen nation is not a decided match.

## Consequences

- A3 is reachable because the winner can finish: the margin drops when the enemy is nearly gone, which
  is the rule that turns a 397-to-3 position into a decided match.
- The losing behaviour is measurable rather than decorative: the gate's match test can assert that a
  nation behind on tiles still issues attacks and still settles, rather than sitting still.
- Surrender becomes available in T-014; when it does, the losing rung gains a branch, and D-004's peace
  vote joins it. Neither is T-013's to add.
