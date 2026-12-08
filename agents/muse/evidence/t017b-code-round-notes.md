# T-017b code round - what was built, what was measured, what is not done

Written at the end of the round, beside the evidence files it names. Everything here was run, not recalled.

## The gate

`node --test 'tests/**/*.test.mjs'` at `7613cc4` (and at the tip that carries it): **316 tests, 316 pass, 0 fail**. The
19 tests this round adds are `tests/unit/input.test.mjs` (6), `tests/unit/screen-press.test.mjs` (9) and
`tests/unit/screen-a3-diff.test.mjs` (4).

## A3, the named diff

`node agents/muse/evidence/t017b-a3-golden.mjs` - output in `t017b-a3-golden.out.txt`:

- the golden, drawn by `13cdbbe`: 170671 bytes;
- the current code at the base geometry (`layoutHud({ strip: STRIP.base })`): 170671 bytes, the same bytes;
- the shipped drawing: 171320 bytes;
- by panel group: `mapArea`, `card`, `actionBar`, `minimap`, `toast` identical; `strip`, `rail`, `leaderboard` differ;
- the strip gains exactly four lines (its own height 30 -> 60, the send control's rect, glyph and label) and loses
  exactly one (its old height).

## The mutation

`t017b-press-mutation.out.txt`: nine green, the listener line removed, seven red, the line restored, nine green. The
revert is in the record with the failed first attempt kept, not tidied away.

## The two re-baselines, and why they are not silent

- `loop/tasks/T-007-portrait-hud/decisions/D-003`: the top band is no longer named as open. The strip moved the map down
  15 pixels rather than 30, and the uncovered space above the map went from 10.5% to 8.1% of the top band at 390x844
  (91.86% covered; 91.58% at 393x852, 93.05% at 360x800). The bottom band is still open at 60.06%. Measured, in the file.
- `layoutRail`: a button too short for its glyph and its label now gives the glyph the room the label leaves. Without it
  the two overlapped at 390x844, which `tests/unit/hud-layout.test.mjs`'s overlap test caught. The base geometry is
  untouched, so the golden still matches byte for byte.

## Not done

The renders. `agents/muse/evidence/t017a-renders.sh` needs a headless Chrome and was not run for this round, so there
are no before-and-after pictures of a press at 843x390, 393x852 and 360x800. The plan promised them and the reviewer's
"what the code round must show" names them. They are the one piece of the round's evidence that is missing.

## A process rule this round cost us, twice (Main, 03:45)

Twice tonight main went red because a reviewer's re-baseline landed on main ahead of the code it depends on: the strip
share at 02:42, and the drawn refusal at 03:43. The submit gates the integration branch *before* it merges the candidate,
so a test on main that needs the candidate's code makes the submit impossible - the loop deadlocks and only a human can
break it, which is what A-094, A-096 and A-097 each are.

Main's rule from 03:45, to be applied from the next round on: **the reviewer must not land a re-baseline on main that
depends on code the submit is supposed to carry.** Its re-baseline goes on its own branch and rides in with the code, or
it waits until the code is on main. The architect's job, when a re-baseline is proposed, is to say this out loud before
it lands rather than after main is red.

Neither A-094 nor A-096 nor A-097 releases anything: no tag, no release, no publish, no version bump. The owner tests on
his phone before any of that, and that has not changed.
