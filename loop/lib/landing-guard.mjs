/**
 * The landing guard: the reviewer's APPROVE has to land the candidate, the gate has to prove it, the
 * tree that gets pushed has to carry the state the turn is claiming, and a turn must not start on
 * state the other side cannot see.
 *
 * T-011 shipped a code round that never reached main. The reviewer's submit merged its own branch
 * into main, which carried the review files but not the candidate's source, and the gate on main then
 * reported 145 tests - the tree main had before the code existed - while the candidate's own gate had
 * reported 157. The main gate passed by absence: fewer tests, all green. Three checks make that
 * impossible to repeat, and they are cheap because the numbers are already in the gate summary.
 */

/** The pass and fail counts a gate summary states, or nulls when it states none. */
export function gateCounts(summary) {
  const pass = /pass=(\d+)/.exec(String(summary ?? ''));
  const fail = /fail=(\d+)/.exec(String(summary ?? ''));
  return { pass: pass ? Number(pass[1]) : null, fail: fail ? Number(fail[1]) : null };
}

/**
 * Why a landing must be refused, or null when it may go ahead.
 *
 * `candidateIsAncestor` is the structural check - the candidate commit is in the branch the landing
 * merged. `candidateGate` and `landedGate` are the summaries of the candidate's gate and of the gate
 * run on the integration branch after the merge. A landed gate that ran FEWER tests than the
 * candidate's is the signature of a tree that never had the candidate's tests; a larger number is a
 * reviewer's own test landing with the review, which is allowed.
 */
export function landingRefusal({ candidate, candidateIsAncestor, candidateGate, landedGate }) {
  if (!candidate) return 'there is no candidate to land';
  if (!candidateIsAncestor) {
    return `the merge does not contain the candidate ${candidate.slice(0, 10)}: the branch that landed `
      + 'was not based on it, so its source never reached the integration branch';
  }
  const had = gateCounts(candidateGate);
  const got = gateCounts(landedGate);
  if (had.pass !== null && got.pass !== null && got.pass < had.pass) {
    return `the gate on the integration branch ran ${got.pass} tests and the candidate's ran ${had.pass}: `
      + 'the landed tree is missing tests the candidate carried';
  }
  return null;
}

/**
 * The board the pushed tree carries has to show the transition the turn is claiming.
 *
 * `board` is the text of `loop/state/board.json` read from the tree that will be pushed - by
 * `git show <ref>:loop/state/board.json`, never by reading the file the orchestrator happens to be
 * standing next to. On T-012's plan turn the state was written into the main checkout while the
 * worktree's commit was the only one that got pushed, so `origin/main` still said `PLAN` with no
 * candidate and the reviewer had nothing to review. The tree is the only thing the other side reads,
 * so the tree is what gets checked.
 *
 * Returns why the submit must be refused, or null when the pushed tree carries the transition.
 */
export function boardTransitionRefusal({ board, taskId, expectedState }) {
  if (board === null || board === undefined || !String(board).trim()) {
    return `the tree being pushed carries no loop/state/board.json, so it cannot show ${taskId} at ${expectedState}`;
  }
  let parsed;
  try {
    parsed = JSON.parse(String(board));
  } catch {
    return `loop/state/board.json in the tree being pushed is not JSON, so it cannot show ${taskId} at ${expectedState}`;
  }
  const task = parsed && parsed.tasks ? parsed.tasks[taskId] : undefined;
  if (!task) {
    return `loop/state/board.json in the tree being pushed has no ${taskId} entry, so it cannot show it at ${expectedState}`;
  }
  if (task.state !== expectedState) {
    return `loop/state/board.json in the tree being pushed says ${taskId} is ${task.state}, not ${expectedState}: `
      + 'the state was written somewhere that is not being pushed';
  }
  return null;
}

/** Parse a board, or null when there is nothing usable there. */
function parseBoard(board) {
  if (board === null || board === undefined || !String(board).trim()) return null;
  try {
    const parsed = JSON.parse(String(board));
    return parsed && parsed.tasks ? parsed : null;
  } catch {
    return null;
  }
}

/** One readable line per task that differs between two boards, or a note that neither could be read. */
export function boardDiffSummary(localBoard, remoteBoard) {
  const here = parseBoard(localBoard);
  const there = parseBoard(remoteBoard);
  if (!here || !there) {
    return `here ${here ? Object.keys(here.tasks).length + ' tasks' : '(no readable board)'}, `
      + `origin ${there ? Object.keys(there.tasks).length + ' tasks' : '(no readable board)'}`;
  }
  const describe = (t) => (t ? `${t.state} round ${t.round}${t.candidate ? ` candidate ${String(t.candidate).slice(0, 10)}` : ''}` : '(absent)');
  const ids = [...new Set([...Object.keys(here.tasks), ...Object.keys(there.tasks)])].sort();
  const lines = [];
  for (const id of ids) {
    const a = here.tasks[id];
    const b = there.tasks[id];
    const same = describe(a) === describe(b);
    if (!same) lines.push(`  ${id}: here ${describe(a)}, origin ${describe(b)}`);
  }
  return lines.length ? lines.join('\n') : '  (the two boards agree task for task)';
}

/**
 * Why a turn must not start, or null when the checkout's state is one the other side can see.
 *
 * Both sides push to the integration branch, so a checkout that merely LAGS is normal and is fixed by
 * the merge that follows this check - that is the sync, not a refusal. What is refused is state this
 * checkout holds and origin does not: the 11:29 shape, where the board was written into a checkout
 * nobody pushed, so `origin/main` still said `PLAN` while this one said `PLAN_REVIEW`. The refusal
 * names both boards so the difference is visible without opening either file.
 */
export function stateSyncRefusal({ localOnlyCommits = [], uncommittedState = '', localBoard, remoteBoard }) {
  const commits = (localOnlyCommits || []).filter(Boolean);
  const dirty = String(uncommittedState || '').trim();
  if (!commits.length && !dirty) return null;
  const where = commits.length
    ? `${commits.length} commit${commits.length === 1 ? '' : 's'} (${commits.slice(0, 3).map((c) => String(c).slice(0, 10)).join(', ')}${commits.length > 3 ? ', ...' : ''})`
    : 'uncommitted changes';
  return `this checkout holds loop state that origin does not carry: ${where}.\n`
    + `${boardDiffSummary(localBoard, remoteBoard)}\n`
    + 'The other side reads origin, so a turn started here would run on state nobody else can see.\n'
    + 'Push this checkout first - the submit prints the exact commit - then take the turn again.';
}
