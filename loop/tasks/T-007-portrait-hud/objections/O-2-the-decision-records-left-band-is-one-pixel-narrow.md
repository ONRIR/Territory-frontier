# O-2 - The decision record's left band is one pixel narrow

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-003 records the left band as 7x242 = 1,694 square pixels; the fit makes it 8 wide, 1,939, so the record's own measurement is wrong even though its conclusion holds.

D-003 states the two side bands' areas as 1,694 and 1,936 square pixels and uses them to decide they are
under A2's 2,000-pixel threshold. The left band is 8 pixels wide, not 7, so the stated 1,694 is not the
band the fit produces. The conclusion survives - 1,939 is still under 2,000 - but a decision record
whose numbers do not match the fit is what a later task will cite, and the margin here is 61 pixels, not
the 306 the record implies.

Evidence: fitViewport puts the map's left edge at exactly x = 8, and the plan's own table gives the right band as 8 wide while the left is 7.

- `fitViewport({ map, viewport: { width: 390, height: 844 }, padding: 8 })` puts the map's left edge at
  exactly `x = 8` (the usable width is 374 and the map fills it exactly), so the left band is 0..8:
  8 x 242.37 = 1,939 sq px. The right band is 8 x 242.37 = 1,939 as well.
- D-003: "The left and right bands (1,694 and 1,936 square pixels) are under A2's 2000-pixel threshold"
  - 1,694 is 7 x 242, and the plan's own table repeats "left | 7x242 | 1,694" while giving the right
  band as 8 wide. The two cannot both be right for a centred fit.

Proposed fix: state both side bands as 8 x 242.37 = 1,939 in D-003 and in the plan's table, and have the A2 test compute them from the fit rather than from the record.

State both side bands as 8 x 242.37 = 1,939 in D-003 and in the plan's table, and have the A2 test
compute them from the fit rather than from the record, so the threshold decision is measured and the
record can only agree with it.

## Architect response

Accepted: both side bands are 8 x 242.37 = 1,939 square pixels, and revision 1's 7 and 1,694 were an
artefact of rounding the fit's left edge down. D-003 and the plan's table now say 1,939 each, and the
margin to A2's threshold is 61 pixels, not the 306 the old numbers implied.

The A2 test derives the bands with `mapBands` from the rectangle `fitCamera` and `fittedMapRect` give
and compares the set named in D-003 against the set it measures, so the record can only agree with the
measurement - no side-band width is written into the test.
