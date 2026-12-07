# D-008 - The balance argument: the fights this system has to produce

Status: decided. Rev 1, 2026-12-07.

## Context

Section 4.2: "numerical superiority alone should not always be enough". A3 requires a supplied,
experienced smaller force to beat a larger unsupplied one, and the same fight reversed to lose. A3 is
therefore not a formality - it is the criterion that decides whether the numbers do what the document
says, and the arithmetic has to be worked out before the code is written, not after.

## The arithmetic

Plains, `d = 1`, so T = 100 for both sides. Levels from D-005, S from D-004.

**Fight 1 - six supplied veterans defend against ten unsupplied attackers.**

- Attacker, 10 infantry, attacking from a far tile at `supplyAt = 20`: B = `10 x 6 = 60`,
  S = `max(25, 20 - 10) = 25`, E = 100 (green). `P = 60 x 100 x 25 x 100 = 15,000,000`.
- Defender, 6 infantry on good ground at `supplyAt = 100`, points 50 so E = 120: B = `6 x 8 = 48`,
  S = `100 - 6 = 94`. `P = 48 x 100 x 94 x 120 = 54,144,000`.

The smaller force wins by 3.6x. A3's first direction.

**Fight 2 - the same six attack the same ten, on the ten's home ground.** The six are now the attackers
and the ten are the defenders at `supplyAt = 100` with their own draw of 10, S = 90:

- Attacker, 6 infantry: B = `6 x 6 = 36`, S = 94, E = 120. `P = 36 x 100 x 94 x 120 = 40,608,000`.
- Defender, 10 infantry: B = `10 x 8 = 80`, S = 90, E = 100. `P = 80 x 100 x 90 x 100 = 72,000,000`.

The six lose. A3's second direction, and it is the same two forces with the roles swapped, so nothing but
role, position and supply separates the two outcomes.

**Fight 3 - numbers still decide.** Forty unsupplied infantry attack the same six defenders:

- Attacker, 40 infantry: B = 240, S = 25, E = 100. `P = 240 x 100 x 25 x 100 = 60,000,000`.
- Defender, 6 infantry: `P = 54,144,000`.

The forty win, by 1.108x. Section 4.2 says numerical superiority should not *always* be enough, so there
must exist a ratio at which it is: forty against six - 6.67 to one - on plains, against a supplied veteran
line, is that ratio.

## Why the supply floor is 25 and not 10

The floor is the single number that decides whether supply is a factor or a trump card. With a floor of
10, forty unsupplied infantry score 24,000,000 and lose to six defenders - a 6.67x headcount beaten by
supply alone, which contradicts "should not always be enough" in the other direction: it would make
numbers *never* enough. The floor the arithmetic actually requires is **23**: the attacker's B x T x E is
240 x 100 x 100 = 2,400,000, and 54,144,000 / 2,400,000 = 22.56, so 22 loses (52,800,000) and 23 wins
(55,200,000). 25 is chosen one above that boundary for its margin, 60,000,000 / 54,144,000 = 1.108x. At 25
supply swings a fight by up to 4x (100 against 25), 3.8x in the fight worked above, which is decisive at
equal numbers and still beatable at 6.67 to one.

## What this record is not

It is not a claim that the game is fun, and it is not a claim about any other terrain, unit mix or
match length. It is a claim that at three concrete force ratios the system produces the three outcomes
the document asks for, and the A3 test builds exactly these three fights with these numbers, so a later
change to any factor that breaks one of them fails a test whose name says which one.

## Consequences

D-004's floor is 25. A3 asserts all three fights.
