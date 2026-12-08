# O-5 - The eight-row toast assertion could not fail

Status: RESOLVED
Closed: fixed in `b1d6fe6`, verified by the reviewer at round 4 by mutation.
Raised by: reviewer
Round: 4
Target: code
Severity: major

Reason: The A1 leaderboard test replaced an exact equality with a floor that had slack under it. In the eight-row case the
hud takes T-003's arrangement, where the toast is 6% of the viewport height: 50.64 pixels at 390x844. The two lines it draws
need `CONTENT_MINIMUMS.toast`, 40. The replacement asserted `eight.panels.toast.h >= CONTENT_MINIMUMS.toast - 1`, which is
39, so the toast could lose eleven pixels and the test would still pass. That is the defect class this round exists to
remove: an assertion that cannot fail on the regression it names.

Evidence: `tests/unit/hud-layout.test.mjs`, the eight-row block of `A1: the leaderboard is as tall as its rows need at
390x844, and T-003's height at 844x390`, as it stood at `33dfcf9`. Arithmetic: `0.06 * 844 = 50.64`, floor 40, old
assertion 39, so 39.64 pixels passed.

Proposed fix: assert the share T-003 gives the toast at this viewport, within a pixel, and the two-line floor with no slack
under it, so both halves can fail.

## Architect response

Fixed in `b1d6fe6` before the review, and verified here rather than taken on trust. The test now asserts
`Math.abs(eight.panels.toast.h - SHARES.toast[1] * PORTRAIT.height) <= 1` and `eight.panels.toast.h >= CONTENT_MINIMUMS.toast`.

Verification, by mutation on `b1d6fe6` in the review worktree, each reverted:
- `portraitPanels` draws the toast 11 pixels short of its share: the toast is 40, the share 50.64, and the test fails with
  `the eight-row toast is 40 pixels, T-003 gives it 50.64 at this viewport`. The old assertion would have passed at 40.
- Drawn 12 pixels short: 39, and the same assertion fails first.
