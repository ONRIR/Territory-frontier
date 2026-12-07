# D-005 - Both `resize` and `orientationchange` bind, and the dedupe is on the viewport value

**Chosen:** `mountScreen` binds both events and compares the resulting viewport to the last one it drew at, rather
than choosing one event or trusting either to be the only one that fires.

**Why:** not every browser fires `orientationchange`, and where it does fire it arrives with a `resize` for the same
rotation. Choosing one event would leave a device that fires only the other with a drawing that never updates; binding
both without the dedupe would draw twice for one rotation, which D-003 already makes expensive.

**How it is proved:** A5 fires a resize and an orientation change for the same rotation and asserts one draw, then
fires a resize alone and asserts one more.
