# T-024 - The two languages

**Requester:** the orchestrator operator (Main), at 20:31 EET on 2026-12-07, from the owner's ruling relayed to
both roles.
**Depends on:** T-017a (the visual stage's border work), T-017b (the page as the owner will use it). **Position:
after T-017a, before the colour pass.**

## Why this task exists

The owner's design document makes the language part of the definition of finished: the interface is Arabic and
English (the row `اللغة | العربية والإنجليزية`, `docs/design/game-design.md:1054`, and again at `:2031`). Nothing in
this loop's record carried it - no task, no string table, no test - and every string the HUD draws is English and
written where it is drawn. The owner ruled at 20:31 on 2026-12-07 that the requirement is registered now and the
table lands after T-017a and before the colour pass.

## In scope

1. **One string table**, holding every user-visible string the game draws, with an entry per string per language:
   Arabic and English.
2. **The HUD reads the table.** No user-visible string is written where it is drawn, and a string the table does not
   hold is a test failure, so the rule survives the next task that adds a label.
3. **Arabic renders right to left** where the drawing carries direction: a panel's text direction, a row's
   alignment and the order of a mixed Arabic-and-number row are decided and tested, not left to the font.
4. **The two languages are one code path**, chosen by one argument, so a test can draw both at the same state.

## Out of scope

- A palette or layout change: the colour pass is its own stage, after this.
- Translating the design document or the repository's own records: the game's interface only.
- A new panel or control.

## Rules that apply to this task

- **From the commit that lands the table, no UI string ships without an entry in it.** That is the owner's rule of
  20:31, and a test asserts it by walking the drawn SVG for text the table does not hold.
- The table is data, not code: one module, both languages, and a missing key fails rather than falling back
  silently to English.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the draws in
both languages.
