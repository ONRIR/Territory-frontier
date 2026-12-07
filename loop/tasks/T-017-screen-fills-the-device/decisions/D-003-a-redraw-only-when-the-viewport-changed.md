# D-003 - A redraw only when the viewport actually changed

**Chosen:** `mountScreen` keeps the last viewport it drew at, and a `resize` whose size equals it draws nothing.

**Why:** one full redraw is 42.9 ms and a 216,174 byte string at 393x852, measured on the current screen by
`agents/muse/evidence/t021-share-and-clock.mjs`. `resize` fires for reasons that do not change the viewport - a
scrollbar appearing, a soft keyboard, a browser bar sliding - and each of those would cost a full rebuild on a phone.

**How it is proved:** A5's second half counts the draws: two identical resize events produce one draw, and a real size
change produces one more.
