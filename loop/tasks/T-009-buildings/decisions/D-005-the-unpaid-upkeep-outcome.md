# D-005 - What happens when a nation cannot pay its upkeep

**Decision.** Upkeep is paid whole or not at all. `settleUpkeep` asks the nation for the full gold
upkeep - its size and its buildings - and either pays it in full, or pays nothing, idles every building
for that step, and reports the shortfall. A stock never goes negative and no debt is carried.

**Why not a partial payment.** A partial payment needs a rule for who gets paid first, a rule for what
happens to the rest, and a way to represent a half-run building - three inventions, each of which a later
task would have to keep. "Whole or nothing" needs one sentence and one test.

**Why the buildings idle rather than being destroyed.** Section 12.1 asks that a big state bear larger
administration costs, not that a bad step should be catastrophic. Idling costs the player the production
it was counting on, which is a real consequence, and it is reversible the moment the nation can pay
again - so a player who overbuilds has a bad step rather than a dead nation. Destruction would also need
a rule for which building dies and a rule for the rubble, and neither is in the document.

**What the numbers do.** On a refusal, the yield for that step is the tiles' yield alone - every
building's production is zero - and the **gold** upkeep is not charged, so the nation's gold is
unchanged. The **food** upkeep is still charged, because it is the population's and not the buildings':
people eat whether or not the harbour has a crew. That is
what A4's test compares: the same state, short of gold, produces the tiles' numbers, keeps every stock at
or above zero, and gets a refusal naming the shortfall.

**What this is not.** It is not a rule about the tax level, unrest or stability; those are the systems
that own them. And it is not a rule about what a *nation* does when it is short - T-011's step engine
decides when to call `settleUpkeep`, and this record only says what the call answers.
