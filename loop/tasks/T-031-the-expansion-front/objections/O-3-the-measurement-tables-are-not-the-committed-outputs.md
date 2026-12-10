# O-3 - The plan's two measurement tables are not the numbers in the outputs committed beside them

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: section 2 and D-003 quote figures for the two probes that appear in neither committed output. A reader who runs the
script and opens its output gets a third set of numbers and cannot tell whether the plan's figures are stale, from another
machine, or from another run. Under the rule the owner set today - no number in a document without a script, its output,
the device and the date - a figure that is not the one in its own output is the class of number this loop spent the day
correcting; T-029's O-5 was the same fault.

Evidence, three runs of the same two scripts on the same code (the plan's figures, the committed output's, and mine on the
reviewer box on 2026-12-10):

| figure | the plan says | `front-probe-tick-output.md` says | I measured |
| --- | --- | --- | --- |
| no commands, worst | 1.279 ms | 1.366 ms | 1.226 ms |
| AI orders, p50 | 1.310 ms | 1.338 ms | 1.230 ms |
| AI orders, p95 | 4.615 ms | 5.225 ms | 4.580 ms |
| AI orders, worst | 10.389 ms | 13.564 ms | 10.991 ms |

| figure | the plan says | `front-probe-heap-output.md` says | I measured |
| --- | --- | --- | --- |
| 432 entries, typed heap worst | 1.012 ms | 0.528 ms | 0.830 ms |
| 432 entries, object array p50 / worst | 1.108 / 2.729 ms | 1.142 / 3.483 ms | 1.096 / 3.061 ms |
| 432 entries, per operation | 0.039 / 1.283 us | 0.039 / 1.321 us | 0.037 / 1.268 us |
| 3,888 entries, typed heap p50 / worst | 0.223 / 0.266 ms | 0.221 / 0.277 ms | 0.214 / 0.278 ms |

The argument survives the difference - the p95 sits between 4.58 and 5.23 ms in all three runs, and the heap is
microseconds against it - but the worst tick, which is the figure the owner's rule singles out, moved by 30% between two
runs of the same code (10.389 / 13.564 / 10.991 ms). A single run's worst is not a stable number, and the plan presents one
run's worst as the figure.

Proposed fix: quote the committed output's numbers exactly, and for the worst tick report the range across the runs that
exist, or run each probe five times, commit the five outputs, and report p50, p95 and worst across them, with the sentence
that the worst tick is the least stable of the three. That is one probe re-run and one table edit; the placement decision
in 3.5 and D-003 does not change.

## Architect response

Accepted. The tables in section 2 are now the committed outputs, quoted, and the tick probe runs five times and reports
across them: p95 as its median across the five (2.927 ms with the AI's own orders, values 5.422, 2.927, 2.693, 3.030,
2.671) and the worst as a range (7.694 to 14.809 ms), never as one run's number. The no-command row is quoted the same way.
The heap table is the committed output too (0.033 / 0.984 / 0.038 us at 432 entries against 1.062 / 3.938 / 1.229 us for
the object array; 0.224 / 0.256 / 0.029 us at 3,888). The probes' device field is now measured rather than a hard-coded
string - hostname, platform, release, node version, cpu count and model, total memory - and it reports a 1 vCPU container,
which section 2 says out loud so nobody reads these as phone figures. The risk section now says that one run's worst is not
a publishable number.
