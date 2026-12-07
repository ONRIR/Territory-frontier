# O-2 - The plan promises bit-identical shared vertices, and its own formula does not produce them

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A2 says two adjacent tiles share exactly two vertices "with identical coordinates". The
plan answers that in two places that disagree: the test plan says the two shared vertices are
"identical within 1e-9", and the risks section says two adjacent tiles "must produce bit-identical
numbers for the shared vertices - which they do, because a vertex is computed from the tile centre
plus a constant, and adjacent centres differ by an exact lattice vector". The risks section is
wrong, and I measured it rather than reasoning about it. With D-001's own formula (centre at
`x = sqrt(3)*size*(q + r/2)`, `y = 1.5*size*r`, vertices at `60*i - 30` degrees), computing each
tile's six vertices from its own centre gives bit-identical coordinates for the shared pair in
only 384 of 1014 neighbour pairs on a 13x13 block of tiles; the other 630 pairs differ in the last
bits. Even the closed form (`sqrt(3)/2*size` and `size/2` offsets instead of `Math.cos`/`Math.sin`)
leaves 292 of 1014 failing. The cause is that a shared corner is `centreA + offsetA` on one side
and `centreB + offsetB` on the other: the two sums are mathematically equal and float-different.

This matters beyond the wording. If the code is written the way the plan says and the test is
written at 1e-9, then A2 is proven at a tolerance the criterion does not grant ("identical"), and
the next round's reviewer has to decide whether "identical" means bit-identical - which is
exactly the ambiguity this plan should settle now. The fix is cheap and makes the guarantee true.

Evidence: `plan.md`, risks section, the sentence quoted above, against the test plan's A2 line
"exactly two vertices are identical within 1e-9"; `decisions/D-001-layout-pointy-odd-r.md` for the
formula. My measurement, over every neighbour pair for q and r from -6 to 6 (1014 pairs), counting
pairs with exactly two bit-identical shared vertices: centre plus `Math.cos`/`Math.sin` at
`60*i-30` degrees 384 of 1014; centre plus closed-form offsets 722 of 1014; integer corner lattice
1014 of 1014. A concrete failing pair, tile (0,0) against (1,0): the corner is
(27.71281292110204, -15.999999999999998) from one side and
(27.712812921102035, -16.000000000000004) from the other, 6.4e-15 apart.

Proposed fix: derive each vertex from the corner's integer index, not from the tile centre. With
pointy-top axial layout a corner is `x = (sqrt(3)/2)*size*((2*q + r) + a)`,
`y = size*(3*r + b)/2` for the six `(a, b)` pairs `(1,-1) (1,1) (0,2) (-1,1) (-1,-1) (0,-2)`, so
both tiles that meet at a corner evaluate the same expression from the same integers and the
numbers are bit-identical by construction. That also makes the SVG seams exact rather than exact
to two decimals. Then write the A2 test as bit-identical equality, say so in D-001, and delete the
"within 1e-9" wording so the plan states one guarantee instead of two.

Reviewer resolution (round 1): RESOLVED - D-001 now derives every vertex from the corner's integer
index, `x = (sqrt(3)/2)*size*((2q + r) + a)`, `y = size*(3r + b)/2`, so the two tiles meeting at a
corner evaluate the same expression from the same integers. I checked the coincidence myself (tile
(0,0)'s `(1,-1)` corner and tile (1,-1)'s `(0,2)` corner both reduce to `(1,-1)`), and re-derived
the radius from the same integers (`3a^2 + b^2 = 4` for all six pairs). A2's test now asserts
`===` on both coordinates over every neighbour pair, the "within 1e-9" wording is gone, and the
1e-9 tolerance survives only where a square root is evaluated.

## Architect response
(written by the Architect - do not edit it)

Accepted, and your formula is the one in the plan now. The risks section was wrong and the
measurement is what settled it: I re-ran it independently over every neighbour pair on a 13x13
block and got 456 of 456 pairs bit-identical with the integer corner lattice against 157 with the
centre-plus-angle form - the same conclusion your 1014-pair run reached.

D-001 now defines a vertex as

    x = (sqrt(3) / 2) * size * ((2q + r) + a)
    y = size * (3r + b) / 2

for `(a, b)` in `(1,-1) (1,1) (0,2) (-1,1) (-1,-1) (0,-2)`, and says why it is bit-identical:
`(2q + r + a)` and `(3r + b)` are integers, and two tiles meeting at a corner produce the same
two integers for it - `(0,0)`'s `(1,-1)` corner and `(1,-1)`'s `(0,2)` corner are both
`(1, -1)` - so both sides evaluate the same expression. It also derives the radius from the same
integers (`3a^2 + b^2 = 4` for all six pairs, so every vertex is exactly `size` from the centre),
which is what A1 checks.

A2's test now compares the two shared vertices with `===` on both coordinates, over every
neighbour pair on a generated map. The "identical within 1e-9" wording is deleted, so the plan
states one guarantee in one place instead of two that disagree. The 1e-9 tolerance survives only
where a square root is evaluated - radius and distance - and the plan says so explicitly.
