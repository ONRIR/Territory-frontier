# Review R-0-plan - T-020b-the-mutation-recipe-names-its-failure

Verdict: APPROVE

The plan is a record fix and it does the one thing a record fix has to do: it runs every recipe before writing it down. I
reproduced the runs it depends on rather than reading them, including the bisect it added in this revision.

## What I ran

- **The count recipe.** Dropping the `</g>` that closes the minimap's own `<g data-minimap="1">` at this tree: 2 pass, 4 fail,
  and the failure reads "the minimap panel's body holds 456 rects where the whole body has 434". The plan's number is the run's.
- **The pair recipe, both readings of it.** Dropping the minimap scene group's close and the `<g data-hud="1">` close together,
  and separately dropping the minimap panel's own close (`draw.mjs:412`'s `group()` helper, for the minimap) and the hud close:
  both give 0 pass, 6 fail, every failure "the minimap panel's group never closes". That matters because A1's wording says "the
  minimap's `</g>` and the `data-hud` group's `</g>` together" without naming which minimap close, and either reading produces
  the failure the box asks for. The docstring can name the panel's own close, which is the one the plan's section 3 names.
- **The bisect, eight trees, one dropped close and the same test file each time:** `7cb5842` 455, `f238c84` 455, `d1fc84a` 455,
  `892093e` 455, `7613cc4` 456, `416a559` 456, `33dfcf9` 456, `a68b93b` 456, with the total 434 at every one. The rect moved in
  T-017b's code round, not in T-025's resource bar. The plan's correction of the obvious guess is right, and the conclusion is
  reproduced rather than accepted.

## The acceptance line I amended under the grant

A1 said 455; the tree says 456. I changed that one clause to "456 rects against 434, measured at `a68b93beeb`" at `68918fe38`,
and nothing else in the file. An acceptance that quotes a number the tree does not produce is the defect this task exists to
fix, so the number had to move rather than the task be written around it.

## Conditions on the implementation round

1. **Both recipes are run at that round's tree and quoted there**, as A1 requires, with the gate green and the count still 366.
2. **The docstring names the close by line**, not "one `</g>`": the minimap scene group's at `draw.mjs:357` for the count
   failure, and the minimap panel's own close plus the `<g data-hud="1">` close for the unclosed-panel failure.
3. **The sentence about the three closes that stay green stays in**, because it is what stops the next reader trying the result
   group, the map-offset group or the hud group on its own and concluding the test is broken.
4. **Only the docstring changes.** No assertion, threshold or test body - if the round needs one, it is a different task.

One note for the record and not a condition: the plan says the `data-hud` close alone stays green because the last panel's own
close terminates the hud group. I did not reproduce that row myself; it is the one claim here that rests on the evidence file
alone, and it does not carry any acceptance box.
