# D-012 - the density switch lands with the worker, and the suite does not follow the game's density

Status: PROPOSED
Decided by: architect

Reason: O-3 is right that the first version of the stage table asked for two things that cannot both be true. Stage 1 landed
"the density dial and `match.mjs` reading it" and accepted itself on "the whole suite unchanged", while the dials are set at
72x54 - so the same row moved every scenario test from 432 cells to 3,888 and promised nothing moved. The reviewer's
measurements at `5720a735`: eight steps cost 273 ms at 24x18 and 14,407 ms at 72x54; forty steps cost 1,237 ms and 61,385
ms, and the ground at the limit goes from p1 150 / p2 250 to p1 3,626 / p2 3, which is a different game for the two test
files that build from `MATCH_SETUP`. The gate is 391 tests in 34.2 s today and those two files are 8.7 s of it.

So: `dials.mjs` lands in stage 1 with every name present and **`MAP_WIDTH` and `MAP_HEIGHT` still 24 and 18**, `match.mjs`
reads them from there, and stage 1's claim stays true - the suite is unchanged and the gate stays about 34 s. The switch to
72x54 lands in **stage 4**, in the same commit as the three things that pay for it: the decision in a worker, the decision
cadence, and the step's per-order payment (D-011). A 40-step match at 3,888 takes 61.4 s on this box and one decision there
is seconds, so a density without those three is a game that freezes.

Two things travel with the switch, both named in the plan: the demonstration is re-taken at 72x54, and the two test files
that build from `MATCH_SETUP` - `tests/unit/match-ai-versus-ai.test.mjs` and `tests/unit/screen-ending.test.mjs` - take a
24x18 setup of their own instead of the game's. That is the second half of the decision: a test that asserts a match outcome
should not follow the shipped density, or every future density change re-baselines assertions about the AI and the ending
that have nothing to do with the map's size. With the setup of their own, their assertions stay true and the gate keeps its
cost, and the density dial governs the game rather than the test suite.

The march and the video move from stage 4 to stage 5. His gate is "after the march phase, before anything else proceeds",
and it still is: the march is the fifth stage and the video sits at its end, before the drawing budget. What changes is that
the density and the worker now come before it, so the video shows his map at his density rather than the old one with a
five-second freeze in it.

Alternatives considered: **(a) stage 1 ships 72x54 and its acceptance is rewritten to what that is** - the reviewer's option
B, rejected: it puts a 61-second match and a decision of seconds into stages 1 to 3, before the worker exists, and the video
at the end of the march phase would then be of a game that stops for five seconds at a time. **(b) leave the switch until
after the drawing budget** - rejected: the drawing budget and the video are both measured on his real map, and measuring
them at 432 would answer a question he did not ask. **(c) keep the stage order and fold the worker and the density into the
march stage** - rejected: one stage would carry the march, the page's loop, the worker, the cadence and the density, and a
stage that large is where a regression hides.

Consequences: stages 1 to 3 run at 432 cells and every number the plan records at 432 stays the reference they are compared
against. Stage 4 is the only commit that changes the map, so a bisect for "the game got slow" lands on one commit. The two
test files change in the same commit and in no other way: a setup object and the seed they already pass.
