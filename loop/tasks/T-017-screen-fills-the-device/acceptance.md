# T-017 acceptance criteria

Fixed by the requester. The Architect may not edit this file; the Reviewer ticks a box only after verifying it.
Every box needs at least one test that would fail without the work. The three sizes are the owner's: 844x390
landscape, 393x852 portrait, 360x800 the squarer portrait.

## The page fills the device

- [ ] **A1** At each of the three sizes the page draws at the viewport it was given - the drawn SVG's own width
      and height are that viewport's, not a fixed 844x390 scaled by CSS - and no letterboxing appears.

## Every panel inside the screen, at every size

- [ ] **A2** At each of the three sizes every panel is inside the viewport, no two panels overlap, and no
      string, hit rectangle or other rectangle is drawn outside its own panel - asserted with T-016's
      depth-aware panel machinery, at each size.

## The map keeps a usable share

- [ ] **A3** The map's rectangle is at least 60% of the viewport in landscape and at least 25% in each portrait
      size, measured as `mapRect` area over viewport area from the layout itself, and the share is asserted at
      each size rather than described.

## Touch works at every size

- [ ] **A4** At each of the three sizes the build control's hit rectangle is inside its panel and its command
      builds on the selected tile; without the money the same control is refused and the screen is unchanged
      apart from the turn the step advances.

## Automatic, with no setting

- [ ] **A5** The page reads its viewport with no toggle and no stored orientation: a resize from a portrait size
      to a landscape one redraws the landscape arrangement without a reload, and back again.
