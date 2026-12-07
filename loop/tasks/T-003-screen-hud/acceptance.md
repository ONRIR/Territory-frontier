# T-003 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only
after verifying it. Every box needs at least one test that would fail without the work.

## Layout

- [ ] **A1** At 844x390 every panel - top strip, left rail, leaderboard, action bar, minimap,
      nation card, toast - lies inside the viewport, no two panels overlap, and the map area is
      the rest of the screen, with a positive area.
- [ ] **A2** Every panel is within three percentage points of the mockup's share of the screen
      (top strip height 7.7%, rail width 4.2%, leaderboard 11.8% by 30%, action bar 35% by 8.6%,
      minimap 12.5% by 13.6%, card 22% by 25%, toast 20% by 6%), and each panel is anchored to
      the same edge it is anchored to in the mockup.
- [ ] **A3** At 390x844 portrait every panel is still inside the viewport, no two overlap, and
      the map area has a positive area: the layout adapts rather than spilling off the screen.

## Content

- [ ] **A4** The top strip shows exactly six resources - population, money, power, tanks, ships,
      planes - each with a value and a signed delta, formatted with K, M and B suffixes and a
      sign that matches the delta's direction.
- [ ] **A5** The leaderboard shows exactly eight rows in descending value order, numbered 1 to 8,
      each with a colour swatch, a name and a value, and it shows fewer rows when fewer nations
      exist, still in order.
- [ ] **A6** The nation card shows the selected nation's name, population, income per turn,
      manpower and stability, and its five build buttons; the action bar has five entries, and
      the left rail five buttons - each with a hit rectangle that lies inside its own panel and
      overlaps no other hit rectangle.

## Output

- [ ] **A7** The same viewport and snapshot produce a byte-identical SVG string, twice in a row;
      a different turn number or a different leaderboard order produces a different string.
- [ ] **A8** Nothing remote and nothing copied: the built page and every source file it is built
      from reference no remote URL, no base64 data, no font file and no image file, and the page
      is still byte-identical to what `demo/build.mjs` produces.

## The strip's own controls (added at the operator's direction, 2026-12-07)

- [ ] **A9** The top strip carries the game's title at its left edge, inside the strip, and the
      title does not overlap the first resource chip.
- [ ] **A10** The top strip carries the turn indicator: the current turn number and exactly two
      next-turn controls, each with its own hit rectangle inside the strip.
- [ ] **A11** The three top-bar controls - Research, Diplomacy and More - each carry a label and
      a hit rectangle inside the strip, and none of them overlaps another control, a next-turn
      control or a resource chip.
