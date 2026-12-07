# D-006 - Every mark is our own path data, and nothing is imported from the HUD

Status: PROPOSED
Decided by: architect

The mockup shows flags and unit sprites. Neither comes into the repository: a nation's mark is a
colour swatch from `playerColor`, the same call the territory's fill uses, and each unit mark is a
short path built from the box it sits in - a triangle on a base bar for land, a hull with a sail for
sea, a swept wing pair for air.

The three shapes echo the marks T-003 draws for tanks, ships and planes, and they are **redefined
here** rather than imported: `src/render/` does not depend on `src/ui/`, and a render module that
reached into the HUD would invert the layering the rest of the repository keeps. The duplication is
three small paths, and the alternative - a shared glyph module both layers import - is a task of its
own.

Nothing here is a `<image>`, a `data:` URI, a font file, a remote reference, or a trace of the
mockup's artwork; A5 asserts the absence in the page and in every source the page is built from.
