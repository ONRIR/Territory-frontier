# O-10 - the recorded A4 output is a run from before the fix, and the element count is typed in

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: code
Severity: minor

Reason: A4 asks for the per-frame cost "stated as counted numbers with the command that produced them". The numbers now
exist and are right - I reproduced them - and the record of them is not.

First, the file. `agents/muse/evidence/t017a-a4-baseline.out.txt` is new in this round and it is a run at `9e9fef0`,
which is the round-1 tip and predates the seam stroke: it prints `"commit": "9e9fef0"`, `"svgBytes": 145090`,
`"strokedPolygons": 0` and carries no `frame` block at all, because the script did not print one yet. Running
`node agents/muse/evidence/t017a-a4-baseline.mjs` at the candidate prints `"commit": "b853a56"`, `"svgBytes": 171442`,
`"strokedPolygons": 432` and the `frame` block. So the one file that records A4 states the previous round's picture,
and its `strokedPolygons: 0` is the signature of the defect O-6 was raised for. The response to O-8 says the opposite -
"The output is recorded beside the script at `agents/muse/evidence/t017a-a4-baseline.out.txt`", followed by the 171,442
byte and 15.326 ms figures - and the file holds neither.

Second, the count. `agents/muse/evidence/t017a-a4-baseline.mjs:69` sets `elementsRewritten: 1` as a literal. The stub
document exposes exactly one element - `getElementById` returns `stubElement` and its `querySelector` returns the band
for `[data-band="1"]` - so the field could not read anything but 1, and the number A4 is about ("touches only the moving
band") is asserted in the script rather than measured by it. What does carry that claim honestly is next to it:
`attributesWritten` is counted from the stub's `setAttribute` calls, `drawingUnchanged` is computed from the html, and
`tests/unit/front-loop.test.mjs` holds the byte-identity assertion.

A third, smaller thing in the same file: the timings carry no machine. My median on the same code is 11.907 ms
(6.281 to 26.805) against the recorded 15.326 ms (9.767 to 31.857), a 29% spread, and no reader of the record can tell
whether that is a different machine, a different load, or a different picture.

Evidence: `agents/muse/evidence/t017a-a4-baseline.out.txt` at the candidate, whole file; the same script's output when I
ran it at the candidate; the response to O-8 in `objections/O-8-a4-counts-the-full-redraw-but-not-the-frame.md`;
`agents/muse/evidence/t017a-a4-baseline.mjs:59-77` for the stub and the literal; `acceptance.md` A4.

Proposed fix: re-run the script at the tip and write its output over `agents/muse/evidence/t017a-a4-baseline.out.txt`,
so the file and the code cannot disagree; if the round-1 run is worth keeping, keep it under a name that says it is the
round-1 run and do not let it sit in the file the criterion names. Replace the literal `elementsRewritten: 1` with a
count - the stub can record which element each `setAttribute` call came from, so the number is read from what the frame
did rather than typed beside it. Add the machine to the output (for example `os.platform()` and
`os.cpus()[0].model`) beside the timing figures, and point the plan's round-2 section at the regenerated file.

## Reviewer resolution

Closed by: cbe22c6 (the script) and e5c3609 (the regenerated output)

A4 itself is met and the numbers reproduce exactly, so this does not hold the criterion open. What is carried is the
record of them: the committed `.out.txt` is a run at `9e9fef0`, before the seam stroke, and the element count is a
literal in the script. T-017b re-renders and re-measures the same screen, so it is the task that owns keeping the file
and the code in step, and its plan has to say so. The fix is written in the objection above: regenerate into the named
path, count the elements instead of typing the count, and name the machine beside the timings.

Closed at the owner's direction on 2026-12-07 22:01 EET ("take the round, do both - I do not want a stale number left
in the repo"), and both halves are done rather than carried:

- `cbe22c6` replaces the literal with a count. Every element the frame can reach is wrapped, so a write to it - an
  attribute through `setAttribute`, or its own `innerHTML` - is recorded against that element, and `elementsRewritten`
  is the size of the set with the elements named beside it. It reads 1 and names the band on the current code, which
  is the truth rather than the assumption. Proved it bites: with a temporary `redraw()` inside `advance`, the count
  reads 2 and names the map container as well as the band. In that same run `drawingUnchanged` stayed true, because a
  redraw of an unchanged state produces the same bytes - so the count catches a regression the byte comparison cannot,
  which is the reason the field was worth measuring instead of typing.
- `cbe22c6` also prints the machine: platform, release, cpu model and core count. The recorded run is `linux 7.3.4`,
  `Intel(R) Xeon(R) 6975P-C`, 1 core, median 10.647 ms over 25 draws. Two earlier runs of the same code on two
  machines were 11.9 ms and 15.3 ms apart, and a timing nobody can attribute is not reproducible.
- `e5c3609` regenerates `t017a-a4-baseline.out.txt` from the script at `cbe22c6`, so the file now says
  `"commit": "cbe22c6"` and carries 171,442 bytes, 432 stroked polygons, 0 `<line>`, 49 `<path>` and the `frame` block
  (1 element, 3 attributes, 87 byte band path, ratio 0.000507, `drawingUnchanged: true`). The file that sat here
  before was a run at `9e9fef0` and printed 145,090 bytes with `strokedPolygons: 0`.
