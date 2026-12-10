# T-016's gate record - prepared, not applied

Status: PREPARED, NOT APPLIED. Nothing in `loop/state/board.json` has been changed by this file.
Ordered by the operator (Main) on 2026-12-10 at 14:00 and shaped at 14:04: prepare the exact diff and stop.
It lands only when the owner gives the word, relayed by Main, and the approvals entry for the protected
path is written from that relay in the same commit. Prepared by the architect on 2026-12-10.

## What wrote the 2026-12-09T00:15 entry

The entry is not undocumented. It has two records and they agree.

1. The write itself is `8b08373`, 2026-12-09 02:11:13 +0200, subject
   "orchestrator: T-027 registered, and T-016's gate entry reads what the log says".
2. Twenty seconds later it was recorded as approval A-114 in `loop/state/approvals.json`, in `99b69fc`
   (02:11:33): kind "protected-path change", paths `["loop/state/board.json"]`, approvedBy "the owner, in
   his ordered review of the project state at 02:08 EET", relayedBy Main at 02:08 EET on 2026-12-09.
3. The history entry carries its own note starting "A-114: ...", with the same reasoning.

A-114 changed the status word from FAIL to INCOMPLETE. It did not put PASS anywhere, and it did not
replace the truncated run in the field: the field still holds the main-checkout run that the harness cap
cut off at 227 ok lines with no verdict line. That is the part this repair addresses. A-114's wording
stands and this diff does not touch it.

## The counts, reconciled

Two numbers were in play for the same round, and they belong to two different trees.

- `d22e626` is the candidate `214424d98d2e668f38b56e495c6365d3f8bbb8fa` merged into the reviewer's
  worktree, before the reviewer added its own file. 240 tests, 240 pass, 0 fail. `reviews/R-1.md` line 49
  gives that run in its own words.
- `52cf9c2` is the tree the reviewer submitted, `d22e626` plus its six adversarial tests in
  `tests/adversarial/t016-panels-on-a-real-board.test.mjs` (three cases at 390x844 and the same three at
  844x390). 246 tests, 246 pass, 0 fail. `R-1.md` line 50 gives that one, and line 5 names the candidate.
- The log in the tree, `gate/gate-r1-reviewer.log`, is the 246 run: 246 `ok` lines, zero `not ok`, verdict
  `# tests 246 # pass 246 # fail 0` at lines 1486-1489, `# duration_ms 145525.491837`. Its tests 48-53 are
  the reviewer's six adversarial cases.
- The architect's own log at its candidate, `gate/gate-r1-architect.log`, holds 240 tests, 240 pass, 0
  fail: the same 240 names as the reviewer's run minus those six.

So 246 belongs to `52cf9c2` and 240 belongs to `d22e626`. The summary in the diff says exactly that and
does not attach 246 to `d22e626`. `52cf9c2` is also the second parent of the merge recorded below, so the
count the record names and the tree that was merged are the same tree.

The run A-114 names as standing in its place, PASS 377/377 at `loop/main` `f1d85e9224` (`3f70075`), stays
where A-114 put it.

## The merge commit for mergedSha

`678bd961a75d40a680f13bf33009514832050777`, "loop(T-016-a4-checks-every-box): round 1 approved by
reviewer", 2026-12-07 18:46:08 +0200, a two-parent merge of `a484b1a` and `52cf9c2`. The reviewed
candidate `214424d98d` is an ancestor of `loop/main`.

## The exact diff

Applied to `loop/state/board.json` as it stands at `loop/main` `53a8c73`. One placeholder fills at
landing: the approval number, from the relay. The gate's `at` is the merge commit's time, as the operator
directed: the record says when the round was approved, not when the repair was written.

```diff
--- a/loop/state/board.json
+++ b/loop/state/board.json
@@ -1167,10 +1167,10 @@
       "returnTo": "PLAN_REVIEW",
       "candidate": "214424d98d2e668f38b56e495c6365d3f8bbb8fa",
       "gate": {
-        "status": "INCOMPLETE",
-        "at": "2026-12-07T16:48:58.118Z",
-        "log": "loop/tasks/T-016-a4-checks-every-box/gate/gate-r1-main.log",
-        "summary": "truncated at the harness cap: 227 ok, 0 not-ok, no verdict line"
+        "status": "PASS",
+        "at": "2026-12-07T16:46:08.000Z",
+        "log": "loop/tasks/T-016-a4-checks-every-box/gate/gate-r1-reviewer.log",
+        "summary": "reviewer's own run at 52cf9c2, the tree it submitted: 246 tests, 246 pass, 0 fail, verdict line present (240/240 at d22e626, before its six adversarial tests in tests/adversarial/t016-panels-on-a-real-board.test.mjs)"
       },
       "history": [
         {
@@ -1235,13 +1235,20 @@
           "at": "2026-12-09T00:15:00.000Z",
           "event": "gate-record-corrected",
           "note": "A-114: the round-1 gate was recorded FAIL with pass=? fail=?. The log holds 227 ok lines, zero not-ok lines and no verdict line, so the run was truncated at the sandbox command cap, not failed. A-032 (6326b8b) made that state read INCOMPLETE and refuse a submit; the gate at main f1d85e9224 is PASS 377/377 (3f70075). The task's acceptance 4/4 was closed by the owner's escalation (f238c84)."
+        },
+        {
+          "at": "<landing timestamp, ISO>",
+          "event": "gate-record-repaired",
+          "role": "architect",
+          "note": "A-<next free number>: the gate field holds the reviewer's own run in place of the main-checkout run that the harness cap cut off. PASS 246/246 at 52cf9c2, the tree the reviewer submitted (240/240 at d22e626 before its six adversarial tests were added), log loop/tasks/T-016-a4-checks-every-box/gate/gate-r1-reviewer.log, verdict lines 1486-1489. mergedSha is set to 678bd96, the round-1 approval merge whose second parent is 52cf9c2. A-114's entry is untouched and its wording stands, including the 377/377 at main f1d85e9224; the INCOMPLETE word now lives only in that entry, not in the field. O-4 stays OPEN: its fix is in the tree at main (d49fe86) and its Status is the reviewer's field."
         }
       ],
       "reviewBase": "e5dcd7d7ae30f8a3a0fbf84fe4b83966a5d50df2",
       "escalation": {
         "reason": "gate-failed-on-main-after-merge",
         "at": "2026-12-07T16:48:58.118Z"
-      }
+      },
+      "mergedSha": "678bd961a75d40a680f13bf33009514832050777"
     },
     "T-017-screen-fills-the-device": {
       "id": "T-017-screen-fills-the-device",
```

Validated before writing this file: the result parses as JSON, every other task entry and every top-level
key is byte-identical, and T-016 differs in exactly these three places.

## What it deliberately does not do

- It does not touch A-114's history entry or its wording, and it does not remove the 377/377 at main
  `f1d85e9224` from the record.
- It does not close O-4. Its substance is in the tree at main (`d49fe86`, the docstring fix with both
  measured runs; write-up in `agents/discussion/reviewer-o4-closure-prepared-2026-12-09.md`). The
  `Status:` field is the reviewer's and no one else writes it.
- It does not write `loop/state/approvals.json`. That entry is the owner's, relayed by Main, written from
  the relay; it is not authored by the architect.

## One honest gap that stays

The reviewer's log carries a duration but no wall clock, and `R-1.md` does not date its run. The gate's
`at` is therefore the merge commit's timestamp, `2026-12-07T16:46:08.000Z`, not the moment the reviewer's
command started. Everything else in the field is measured.
