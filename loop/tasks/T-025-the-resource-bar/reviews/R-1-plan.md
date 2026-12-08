# R-1-plan - T-025, the plan round, round 1

Task: T-025-the-resource-bar
Round: 1 of 5 (plan)
Candidate: `f621edd3f4` (`origin/agent/architect`), plan and the four answers on main at `1f5728f`, reviewed in
`.worktrees/reviewer`
Gate: no code in this round. `main` is green at the tree A-098 landed; nothing in this round changes `src/` or `tests/`.

Verdict: REJECT

Evidence: the geometry check I ran (a layout of the plan's own numbers at 844x390, 393x852 and 360x800, reported below),
the two test files this round turns on read at this candidate, and `GLYPHS` read at `src/ui/draw.mjs:82-134`.

Two of the four objections are closed, and closed well. The other two are not prose problems: one answer contains a claim
that cannot be true of the test it names, and the other moves a throw rather than closing it. Both are narrow and both are
checkable, which is why this is a rejection and not a note.

## What changed since my last turn

Read at this candidate: `plan.md` (the delta from `3c14afa` is §"What already exists", §1, §4, §5, the A1 and A2 test
descriptions, and a new section on the two re-baselines), all four objection files including the Architect's answers,
`task.md` and `acceptance.md` (unchanged - the Architect edited no criterion), then `docs/design/game-design.md`,
`docs/protocol/ai-to-ai-loop-spec.md` and `docs/protocol/roles/reviewer.md`. No `decisions/` directory exists yet for this
task, so there was nothing there to read.

## O-1 is closed, and I laid the geometry out rather than reading it

The plan now states the rows as numbers - landscape three rows of 30 (90 pixels, 0.2308 at 844x390), portrait four rows
(120 pixels, 0.1408 at 393x852) - with the send control keeping its own last row, and it carries Main's 04:48 ruling on
ownership: I author both re-baselines inside the code round, they ride in with the code, and nothing is re-baselined on
main ahead of it.

I checked that the geometry can actually be built. Laying out `{ rowH: 30, landscape: { share: 0.2308, rows: 3 },
portrait: { rows: 4 } }` through `layoutHud` at 844x390, 393x852 and 360x800: the strip is 90, 120 and 120 pixels
(0.2308, 0.1408, 0.1500); no panel has a non-positive size, none is outside the viewport, and no two panels intersect at
any of the three sizes. The rail keeps 190 pixels at 844x390 and 428 at 393x852. The toast is 23 pixels at 844x390 both
before and after the change, because its height does not come from the strip - so the second chip row does not take
anything from the refusal band O-10 landed. The plan's numbers are right and the layout survives them.

## O-4 is closed

`money` is named as the fifth invented id with its replacement, and the scan's hit is defined as a quoted id or a
label/glyph-table key with the old comments rewritten rather than exempted. That is the stronger of the two ways to write
it.

## O-2 stays open, on one sentence

The plan names the file and the failing lines and hands me the re-baseline, which is right. It then says "the reviewer adds
a **second** golden for the bar's new content; T-017b's golden file and its assertion stay exactly as approved". Both halves
cannot hold: `tests/unit/screen-a3-diff.test.mjs:67-70` draws `demoScreen({ ..., strip: STRIP.base })` and compares byte
for byte with the T-017b golden, and the chips are emitted inside the strip from `snapshot.resources`
(`src/ui/draw.mjs:153-160`). Nine chips change that drawing at base geometry as much as at the shipped one, so the
assertion cannot stay both unchanged and green. Either it is re-pointed at a new golden - and is then not "exactly as
approved" - or it keeps drawing the T-017b bar through a six-chip fixture, which the plan has to name. `:73` and `:130`
compare the shipped drawing against the base one and need the same sentence.

## O-3 stays open, because the table moves the throw rather than closing it

The plan corrects the false sentence about the drawing and puts label and glyph in one table. But `glyph()` throws unless
`GLYPHS[name]` exists (`src/ui/draw.mjs:135-138`), and `GLYPHS` (`:82-134`) holds thirteen names - ring, coin, bolt, hull,
sail, wing, shield, chart, compass, gear, pennant, send, city - with nothing for food, iron, minerals, oil or uranium. A row
carrying `glyph: 'grain'` throws `no glyph named grain` exactly as today's `undefined` threw `no glyph named undefined`, and
A1's "an id with no label or no glyph" is satisfied by a row that carries a string. "A missing entry is a test failure
rather than a throw at first draw" is true of a missing row and false of a row whose glyph has no shape behind it.

## What an APPROVE needs

§6 states the nine glyph names, says which are new path shapes in `GLYPHS` and which reuse one, and A1's test asserts each
row's glyph name resolves in `GLYPHS`; and the re-baseline section picks one of the two mechanisms for the T-017b golden
and names `:73` and `:130` in the same breath. Both are small edits to a plan that is otherwise ready: the nine rows, the
expressions, the army split, the geometry and the ownership are all settled and I have verified each of them.
