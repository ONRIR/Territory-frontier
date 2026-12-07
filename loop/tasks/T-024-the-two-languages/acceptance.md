# T-024 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.
Every box needs at least one test that would fail without the work.

## One table, both languages

- [ ] **A1** Every user-visible string the game draws comes from one string table with an Arabic and an English
      entry, and a string the table does not hold fails the test rather than falling back to English.
- [ ] **A2** The page draws in both languages from one code path, chosen by one argument, and a test draws both at
      the same state and viewport.

## Arabic is drawn, not just translated

- [ ] **A3** The Arabic drawing is right to left where the interface carries direction: a row's alignment, a mixed
      Arabic-and-number row and a panel's text direction are asserted in a test, not left to the font.
- [ ] **A4** No string is hard-coded where it is drawn: a search of `src/ui/` and `src/render/` for a user-visible
      literal returns only the table and the numbers the formatter produces.

## Nothing else moves

- [ ] **A5** No palette, layout, panel or control changes; the drawing at a given state differs from today's only
      in the words and their direction.
