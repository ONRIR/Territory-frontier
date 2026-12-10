# T-030 - The AI learns the muster

**Requester:** the owner, through Main: Main's instruction of 2026-12-10 17:30 EET to register the follow-up to T-029.
**Approval to write this file:** the owner's standing authorisation of the T-021 arc, relayed by Main; recorded as A-126.
**Depends on:** T-029, which adds the rule. The premise does not depend on how T-029's review lands: whether or not the
rule changes shape, the AI still does not know the muster exists, and that is what this task is about.

## Why this task exists

The muster raises men on its own, and the AI decides as if it did not. Its forecast counts the men it buys and none of
the men the rule gives it, so it keeps buying what it is already being given and pays the upkeep out of income it has
already committed.

T-029's A6 measured the consequence at seed 7 over forty steps, the treasury never negative in either run: with the match
sending the muster, 870 men and gold +217 / -58, which is +5.425 / -1.45 a step and +0.1808 / -0.0483 a second, lowest gold
30 / 7; without it, 507 men and +1405 / +755, which is +35.125 / +18.875 a step and +1.1708 / +0.6292 a second, lowest
130 / 99.

That is a fact about an AI that does not know the muster exists. It is not a verdict on the rule: the rule is doing what
it was asked to do, and the AI is the part that has not been told. This task is where the telling happens, and where the
A6 comparison gets its meaning.

## In scope

1. **The forecast counts the men the muster will raise.** What `decide` predicts for a step includes the men the rule
   raises in that step at the tiles the nation holds and the point it has chosen.
2. **The AI sends its own muster point.** It names the tile, and moves it when moving it is the better play. With this
   landed the harness no longer has to send one for the AI's own matches.
3. **Its own golden update.** T-028's decide golden changes here, and only here. This is the task where changing what the
   AI decides is the point, and the golden exists to record that change rather than to forbid it.
4. **The comparison repeated on its own terms.** T-029's A6 seed and step count run again, with and without the AI's
   knowledge, so the two rounds' figures sit beside each other.

## Not in scope

- The rule's arithmetic: the rate, the counter's unit, the cap, the spill and the point command are T-029's and are not
  reopened here.
- The density, the decision in a worker, the march, and the drawing budget: stages 4 to 6, in their own tasks.
