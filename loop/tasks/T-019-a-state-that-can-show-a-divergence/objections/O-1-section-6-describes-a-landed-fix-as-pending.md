# O-1 - Section 6 describes a fix that had already landed as work still to come

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Closed: section 6 rewritten at 7d4df8cb60 - it records b08f7a67 as landed, names tests/unit/orchestrator-status-reads-origin.test.mjs, records that cmdPacket was left out, and drops the moved line numbers. Checked on the branch this submit merges, in .worktrees/reviewer at 7f1f71585.
Severity: minor

Reason: Section 6 reads as a proposal awaiting a ruling and a commit - "what this needs before it can be committed", a test
file named `tests/unit/orchestrator-status-sync.test.mjs`, and line numbers for `cmdStatus` at 569 and `cmdNext` at 591. The
work landed at `b08f7a67` before this plan reached review, as one separately revertable commit: `cmdStatus` and `cmdNext` call
`syncFromOrigin()`, the test is `tests/unit/orchestrator-status-reads-origin.test.mjs`, and `loop/README.md` carries the
protocol line. The two added lines moved the functions, so the plan's own line numbers are now two short of the file they name.

A reader who follows section 6 will look for a test file that does not exist and for two functions at line numbers that now
land in the middle of them. That is the stale-reference shape the record has been carrying all night.

Proposed fix: rewrite section 6's last three paragraphs to record the landed commit - `b08f7a67`, the test path
`tests/unit/orchestrator-status-reads-origin.test.mjs`, the fact that both cases fail with the two `syncFromOrigin()` calls
removed and pass with them, and that `cmdPacket` was left out untouched - and keep the options list as the history of how the
ruling was reached. The line numbers can go or be re-read; the commit sha does not drift.
