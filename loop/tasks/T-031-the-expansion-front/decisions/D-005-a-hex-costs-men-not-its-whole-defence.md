# D-005 - A hex costs men, and the defender's men are reduced rather than decided

Status: PROPOSED
Decided by: architect

Reason: today `resolveFight` decides a tile: the loser's defence is not reduced, it is decided in one comparison, and the
tile changes hands whole. The owner's model takes a hex at a time and charges the attacker for each: the attacker loses men
in proportion to the defence it meets, and the defender loses men rather than its whole defence at once.

The function is `frontLoss({ defence, terrain, ratio })`:

- `attacker = ceil(defence * terrainCost * FRONT_LOSS_SHARE / ratio)`, with `FRONT_LOSS_SHARE = 1` and `ratio` the
  committed fraction, so committing a quarter of the army costs four times the men per hex that committing all of it does;
- `defender = min(defence, attacker)`, so the defender's men are reduced by what the attacker paid, never below zero, and
  a defended tile is not emptied by one hex.

On empty ground `defence` is 0 and both are 0. That is stage 1's case and it is his own statement that empty land is much
cheaper. The function is exercised in stage 1 against a fixture carrying a defending stack, so the rule is tested before
stage 2 needs it rather than written in stage 2 against a video.

**Stalling:** a hex whose attacker loss exceeds the men committed at the front does not fall. The front spends the men it
has and stops, and the log records the stall with the numbers, so a player can see why the front stopped rather than watch
it do nothing.

Alternatives considered: **(a) zero the tile's defence and take it, as `resolveFight` does** - rejected: that is the rule
being replaced; **(b) charge a flat men cost per hex whatever stands on it** - rejected: it makes a defended tile as cheap
as an empty one, which is the opposite of what the model is for.

Consequences: the front spends men without a fight resolution, so `src/core/combat.mjs` is untouched this stage and the
two rules coexist until stage 2 decides how a defence is described under the front.
