#!/usr/bin/env node
/**
 * loop/orchestrator.mjs - deterministic orchestrator for the two-agent development loop.
 *
 * No intelligence and no model calls. It owns the turn order, the write lock, the write
 * scopes, the no-deletion guard, the test gate, the round cap, the state machine and the
 * transcript.
 *
 * The two roles do not share a filesystem. Each runs in its own sandbox with its own clone,
 * so the only shared truth is the remote repository:
 *
 *   - the board (loop/state/board.json) and the lock (loop/state/locks.json) are committed on
 *     the integration branch, so every checkout sees the same turn order;
 *   - the Architect works on `agent/architect` and pushes it;
 *   - the Reviewer fetches that branch, runs the gate in its own sandbox, and pushes its
 *     review to `agent/reviewer`;
 *   - every state change is committed and pushed, and every turn starts by fetching.
 *
 * States and their owning role:
 *   PLAN              architect   plan + decision records
 *   PLAN_REVIEW       reviewer    review the plan, approve or object
 *   IMPLEMENTING      architect   code + tests
 *   REVIEW            reviewer    run the gate, review, approve or reject
 *   CHANGES_REQUESTED architect   answer the objections and fix
 *   DONE              -           merged, gate green on main, criteria checked
 *   ESCALATED         -           round cap or a decision code cannot make; a human acts
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchesAny, netExcludedEdits, ownExcludedEdits, scopeViolations } from './lib/scope-attribution.mjs';
import { pickTaskForRole } from './lib/turn-order.mjs';
import { commitStateTo } from './lib/state-commit.mjs';
import { planScopeRefusal } from './lib/plan-files.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** The orchestrator governs the repository's main checkout, whichever worktree starts it. */
const ROOT = (() => {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
      cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return path.dirname(common);
  } catch {
    return path.resolve(HERE, '..');
  }
})();

const LOOP = path.join(ROOT, 'loop');
const CONFIG_PATH = path.join(LOOP, 'config.json');
const STATE_DIR = path.join(LOOP, 'state');
const BOARD_PATH = path.join(STATE_DIR, 'board.json');
const LOCKS_PATH = path.join(STATE_DIR, 'locks.json');
const APPROVALS_PATH = path.join(STATE_DIR, 'approvals.json');
const TASKS_DIR = path.join(LOOP, 'tasks');

const CFG = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

// The gate command as the roles are told to run it, derived from the config so the two can
// never drift. A glob is quoted: the shell must not expand it before node sees it.
import { refusesReviewerFieldEdits, objectionFieldChanges, objectionStrayFields, OBJECTION_FILE, REVIEWER_REFUSAL } from './lib/objection-guard.mjs';
import { refusesCriterionEdits, acceptanceFileChanges, ACCEPTANCE_FILE, ACCEPTANCE_REFUSAL } from './lib/acceptance-guard.mjs';
import { landingRefusal, boardTransitionRefusal, stateSyncRefusal } from './lib/landing-guard.mjs';
import { parseCriteria } from './lib/acceptance-guard.mjs';
import { landReviewArtifacts, gateLogHeader } from './lib/review-landing.mjs';
import { maySkipSecondGate, gateSkipLog } from './lib/gate-skip.mjs';

const GATE_CMD = [CFG.gate.command, ...CFG.gate.args]
  .map((part) => (part.includes('*') ? `"${part}"` : part))
  .join(' ');
const ROLE_NAMES = Object.keys(CFG.roles);
const INTEGRATION = CFG.integrationBranch;
const LOCK_MINUTES = 120;

class Refusal extends Error {}
const die = (m) => { throw new Refusal(m); };

function git(args, cwd = ROOT, opts = {}) {
  try {
    return execFileSync('git', args, {
      cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
      stdio: opts.inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    const out = `${err.stdout || ''}${err.stderr || ''}`.trim();
    if (opts.allowFail) return { failed: true, out };
    die(`git ${args.join(' ')} failed in ${cwd}:\n${out}`);
  }
}

const nowIso = () => new Date().toISOString();
const readJson = (p, fb) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fb);
const writeJson = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n'); };
const readText = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
const taskPath = (base, id, ...rest) => path.join(base, 'loop/tasks', id, ...rest);

const inAny = (patterns, file) => matchesAny(patterns, file);

/* ------------------------------------------------------- remote, the truth */

function revParseOrNull(ref, cwd = ROOT) {
  const r = git(['rev-parse', '--verify', '--quiet', ref], cwd, { allowFail: true });
  return r.failed ? null : r.trim();
}

/**
 * Take the shared state from the remote before reading it. Without this, a checkout that is
 * behind could run a turn that already happened, or miss a lock taken in the other sandbox.
 * Returns false when there is no usable remote (single-checkout use).
 */
function syncFromOrigin() {
  const f = git(['fetch', '--quiet', '--prune', 'origin'], ROOT, { allowFail: true });
  if (f.failed) return false;
  const remote = revParseOrNull(`refs/remotes/origin/${INTEGRATION}`);
  if (!remote) return false;
  const local = revParseOrNull(`refs/heads/${INTEGRATION}`);

  // State this checkout holds and origin does not is state the other side cannot see. A checkout that
  // only lags is normal - both sides push - and the merge below adopts origin's state as the truth.
  // The refused shape is T-012's plan turn: the board written into a checkout nobody pushed, so
  // origin/main said PLAN while this one said PLAN_REVIEW.
  const localOnly = git(['rev-list', `origin/${INTEGRATION}..HEAD`, '--', 'loop/state'], ROOT, { allowFail: true });
  const dirtyState = git(['status', '--porcelain', '--', 'loop/state'], ROOT, { allowFail: true });
  const remoteBoardRaw = git(['show', `origin/${INTEGRATION}:loop/state/board.json`], ROOT, { allowFail: true });
  const unsynced = stateSyncRefusal({
    localOnlyCommits: localOnly.failed ? [] : localOnly.split('\n').map((l) => l.trim()).filter(Boolean),
    uncommittedState: dirtyState.failed ? '' : dirtyState,
    localBoard: readText(BOARD_PATH),
    remoteBoard: remoteBoardRaw.failed ? null : remoteBoardRaw,
  });
  if (unsynced) die(`Refused: ${unsynced}`);

  if (local === remote) return true;
  const m = git(['merge', '--ff-only', '-q', `origin/${INTEGRATION}`], ROOT, { allowFail: true });
  if (m.failed) {
    die(`Refused: ${INTEGRATION} here has diverged from origin/${INTEGRATION}.\n` +
      `The remote is the shared truth. Reconcile by hand; the orchestrator will not run a turn on a diverged branch.`);
  }
  return true;
}

function pushUp(branches) {
  const failures = [];
  for (const b of branches) {
    const r = git(['push', '--quiet', 'origin', `${b}:${b}`], ROOT, { allowFail: true });
    if (r.failed) failures.push(`${b}: ${r.out.split('\n').filter(Boolean).slice(-2).join(' ')}`);
  }
  if (failures.length) {
    console.log('');
    console.log('WARNING: could not push to origin. The other side will not see this turn.');
    for (const f of failures) console.log('  ' + f);
    console.log('  Fix credentials (GIT_ASKPASS) and push by hand before the next turn.');
  }
}

/* ------------------------------------------------------------------ board */

/**
 * A task whose acceptance.md yields no criteria cannot be judged. T-027 is the incident: its file was written as prose
 * ("**A1. ...**" rather than "- [ ] ..."), the loop's own parser found zero boxes, and the code round's APPROVE was
 * refused outright after the reviewer had already verified everything - a round lost to a file shape.
 *
 * The parser is the loop's own (`lib/acceptance-guard.mjs`), so this check cannot disagree with what a review reads.
 * Registration refuses; so does a turn or a submit on such a task, because a round on it can never be accepted.
 */
function acceptanceCriteriaProblem(taskId, base = ROOT) {
  const text = readText(taskPath(base, taskId, 'acceptance.md'));
  if (!text) {
    return `Refused: ${taskId} has no acceptance.md. A task is registered with the criteria it will be judged against, `
      + 'and the loop reads a criterion from a "- [ ] ..." line.';
  }
  if (parseCriteria(text).length) return null;
  return `Refused: ${taskId}'s acceptance.md yields no criteria.\n`
    + `  ${taskPath(base, taskId, 'acceptance.md')} parses to zero boxes, so a review can never be accepted: the loop `
    + 'reads a criterion from a "- [ ] ..." line, and a file written as prose ("**A1. ...**") reads as none.\n'
    + '  T-027 lost a round to exactly this shape. Write each criterion as a checkbox line and register it again.';
}

/**
 * A-124: the plan submit checks the files the plan declares against the submitting role's write scope. T-028 is the
 * incident: its plan named the A1 golden at `tests/fixtures/...`, outside the Architect write scope, so the code round
 * would have arrived with its central artifact unable to land. T-027's uncountable acceptance file is the same class of
 * failure at the other end of the same round. Only the plan stage is checked here; a code round's files are the diff,
 * and the diff has its own scope check below.
 */
function planScopeProblem(role, task) {
  if (task.state !== 'PLAN') return null;
  const wt = path.join(ROOT, CFG.roles[role].worktree);
  const planFile = taskPath(CFG.roles[role].worktree, task.id, 'plan.md');
  const text = readText(path.join(ROOT, planFile));
  if (!text) return `Refused: ${task.id} has no plan.md to submit; the plan round writes one before it submits.`;
  return planScopeRefusal({
    role,
    planText: text,
    planFile,
    include: CFG.roles[role].include,
    exclude: CFG.roles[role].exclude,
    protectedPaths: CFG.protectedPaths,
    acceptance: ACCEPTANCE_FILE,
  });
}

function loadBoard() {
  const board = readJson(BOARD_PATH, { version: 1, run: CFG.run, tasks: {} });
  let changed = false;
  if (fs.existsSync(TASKS_DIR)) {
    for (const e of fs.readdirSync(TASKS_DIR, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      if (!board.tasks[e.name] && fs.existsSync(taskPath(ROOT, e.name, 'task.md'))) {
        // A-120: a task is registered with criteria the loop can read. This is the moment it joins the board, so it is
        // the moment to refuse one that could never be judged.
        const problem = acceptanceCriteriaProblem(e.name);
        if (problem) die(problem);
        board.tasks[e.name] = { id: e.name, state: 'PLAN', round: 0, returnTo: null, candidate: null, gate: null, history: [{ at: nowIso(), event: 'task-registered' }] };
        changed = true;
      }
    }
  }
  if (changed) writeJson(BOARD_PATH, board);
  return board;
}
const saveBoard = (b) => writeJson(BOARD_PATH, b);
const roleOwner = (state) => ROLE_NAMES.find((r) => CFG.roles[r].states.includes(state)) || null;

/**
 * The task a turn belongs to (A-099, Main's 04:37 decision on 2026-12-08).
 *
 * With a role, the lowest-sorted live task **that role owns** - so a live task waiting on the other role cannot block
 * it, which is what deadlocked T-025 behind T-017b on 2026-12-08. Without a role, the lowest-sorted live task, which is
 * what `status`-style callers want. The rule itself lives in `lib/turn-order.mjs` so the regression test can reproduce
 * the deadlocked board without a repository.
 */
function activeTask(board, role = null, taskId = null) {
  const picked = pickTaskForRole({ tasks: board.tasks, role, ownerOf: roleOwner, taskId });
  if (picked.error) die(picked.error);
  // A-100: a fallback is said out loud. The role asked for the task it is on and no turn was open anywhere, so this is
  // the lowest-sorted task it owns - the caller's own validation still decides whether there is anything to submit.
  if (picked.fallback) {
    console.log(`pick: no turn is open for ${role}; falling back to the lowest-sorted task it owns (${picked.id}).`);
  }
  return board.tasks[picked.id];
}

/**
 * A-100: the loop's own turn-order tests run on every turn (Main, 04:39 EET on 2026-12-08).
 *
 * They live at `loop/orchestrator-turn.test.mjs` because the loop/ limit of A-099 put them outside the repository gate's
 * `tests/**` glob. A test that the gate cannot run is a test nobody runs unless something runs it: this is that
 * something, and it runs before the lock is taken so a broken turn order stops the loop instead of steering it.
 */
function loopSelfCheck() {
  const r = spawnSync(process.execPath, ['--test', 'loop/orchestrator-turn.test.mjs', 'loop/state-commit.test.mjs', 'loop/plan-files.test.mjs'], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) {
    const out = `${r.stdout || ''}${r.stderr || ''}`.trim().split('\n').slice(-25).join('\n');
    die(`Refused: the loop's own turn-order and state-commit tests fail, so neither the turn order nor the state record can be trusted.\n${out}`);
  }
}

/* ------------------------------------------------------------------ locks */

const loadLocks = () => readJson(LOCKS_PATH, { holder: null, task: null, acquiredAt: null, expiresAt: null });
const lockHeld = (l) => !!l.holder && new Date(l.expiresAt).getTime() > Date.now();
const clearLock = () => writeJson(LOCKS_PATH, { holder: null, task: null, acquiredAt: null, expiresAt: null });

/* ------------------------------------------------------------------- gate */

/**
 * What a gate run's own output says. A run cut off before its summary is **not a failure**: it is not a run.
 * The first escalation of T-016 was a log truncated at 227 tests with no summary block, recorded as FAIL, and
 * it cost the loop an hour. `incomplete` is the third state, and every caller has to handle it.
 */
function gateOutcome(out) {
  const text = out || '';
  const p = /^# pass (\d+)/m.exec(text);
  const f = /^# fail (\d+)/m.exec(text);
  const c = /^# cancelled (\d+)/m.exec(text);
  if (!p || !f) return { status: 'incomplete', summary: 'pass=? fail=? (no summary: the run did not finish)' };
  const fail = Number(f[1]) + (c ? Number(c[1]) : 0);
  return { status: fail === 0 ? 'pass' : 'fail', summary: `pass=${p[1]} fail=${fail}` };
}

function gateSummary(out) {
  return gateOutcome(out).summary;
}

function runGate(cwd, taskId, label) {
  // A gate on a tree nobody can name is not evidence. `runGate` runs a glob over the files on disk, so an
  // uncommitted or untracked file is gated here and then not landed by the merge: the suite passes on content
  // the branch does not carry. One line, and it fails loudly instead of gating a dirty tree.
  // The gate's own output directory is exempt: the log of a gate that already ran is not content, and
  // leaving it untracked must not refuse the next gate.
  const GATE_OUTPUT = /^(\?\?|\s*[MADRCU?!]{1,2})\s+loop\/tasks\/[^/]+\/gate\//;
  const dirty = git(['status', '--porcelain', '-uall'], cwd, { allowFail: true });
  const dirtyPaths = typeof dirty === 'string'
    ? dirty.split('\n').map((line) => line.trim()).filter((line) => line && !GATE_OUTPUT.test(line))
    : null;
  if (!Array.isArray(dirtyPaths) || dirtyPaths.length > 0) {
    const shown = Array.isArray(dirtyPaths) ? dirtyPaths.slice(0, 20).map((line) => `  ${line}`).join('\n') : `  ${dirty.out}`;
    die(`Refused: the gate will not run on a dirty worktree (${path.relative(ROOT, cwd) || '.'}).\n`
      + 'The gate globs the files on disk, so anything uncommitted or untracked is gated and then not landed.\n'
      + `Commit what you want gated, or remove it:\n${shown}`);
  }
  const { command, args, timeoutSeconds } = CFG.gate;
  const logDir = taskPath(ROOT, taskId, 'gate');
  fs.mkdirSync(logDir, { recursive: true });
  const logPath = path.join(logDir, `${label}.log`);
  const sha = revParseOrNull('HEAD', cwd);
  const treeBranch = git(['rev-parse', '--abbrev-ref', 'HEAD'], cwd, { allowFail: true });
  const branch = treeBranch.failed ? null : treeBranch.trim();
  const header = () => gateLogHeader({ command, args, cwd, sha, branch });

  // Reuse: the same command on the same tree is the same evidence. A code round runs its gate in its own
  // command (`gate`), which writes this same log, and the `submit` that follows reuses it instead of holding a
  // 95-145 second run inside a command that has its own limit. A log from a different tree is never reused.
  if (fs.existsSync(logPath)) {
    const previous = fs.readFileSync(logPath, 'utf8');
    const read = gateOutcome(previous);
    if (sha !== null && previous.includes(`tree: ${sha}`) && read.status !== 'incomplete') {
      return { ok: read.status === 'pass', out: previous, logRel: path.relative(ROOT, logPath), summary: read.summary, status: read.status, reused: true };
    }
  }

  // The run streams straight into its log, which is opened with the header first: a run that is killed leaves a
  // partial log that names its tree, and `gate-read` calls that INCOMPLETE rather than a failure. A log written
  // only on completion would leave nothing to read, which is how the truncated T-016 log read as a red gate.
  const run = (target) => {
    const fd = fs.openSync(target, 'w');
    fs.writeSync(fd, header());
    try {
      execFileSync(command, args, { cwd, stdio: ['ignore', fd, fd], timeout: (timeoutSeconds || 300) * 1000, maxBuffer: 32 * 1024 * 1024 });
    } catch (err) {
      // A failing suite exits non-zero, and a killed run leaves a partial log. Both are read back below, so the
      // exit code is not the verdict: the summary in the log is.
    } finally {
      fs.closeSync(fd);
    }
    return fs.readFileSync(target, 'utf8');
  };

  // The log names the tree it ran on: the same command on two trees gives two counts, and a count
  // without its tree reads as a disagreement rather than as two different checkouts.
  let target = logPath;
  let out = run(target);
  let read = gateOutcome(out);
  // A run cut off before its summary is not a failing test. Re-run it once, and if the second attempt is also
  // unreadable, refuse: a verdict nobody measured is worse than no verdict.
  if (read.status === 'incomplete') {
    target = path.join(logDir, `${label}-retry.log`);
    out = run(target);
    read = gateOutcome(out);
  }
  if (read.status === 'incomplete') {
    die(`The gate could not be read: both runs ended without a summary (last log ${path.relative(ROOT, target)}).\n`
      + 'A run cut off before its summary is not a failing test, so nothing is recorded and nothing is escalated.\n'
      + 'Raise loop/config.json gate.timeoutSeconds, or run the suite by hand and read it.');
  }
  return { ok: read.status === 'pass', out, logRel: path.relative(ROOT, target), summary: read.summary, status: read.status, reused: false };
}

/* ------------------------------------------------------------- transcript */

function transcriptPath(board) {
  const dir = path.join(LOOP, 'runs', board.run || CFG.run);
  fs.mkdirSync(dir, { recursive: true });
  const p = path.join(dir, 'transcript.md');
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, `# Loop transcript - ${board.run || CFG.run}\n\nEvery turn of the two-agent loop, in order, as the orchestrator recorded it.\nArtifacts referenced here live in \`loop/tasks/<task>/\`.\n`);
  }
  return p;
}
const appendTranscript = (board, lines) => fs.appendFileSync(transcriptPath(board), '\n' + lines.filter((l) => l !== null).join('\n') + '\n');

/* ------------------------------------------------------------------- diff */

function changedFiles(cwd, base) {
  return git(['diff', '--name-status', `${base}...HEAD`], cwd)
    .split('\n').filter(Boolean)
    .map((line) => { const [status, ...rest] = line.split('\t'); return { status: status[0], file: rest.join('\t') }; });
}

function assertScope(role, files, foreignOnly) {
  const { include, exclude } = CFG.roles[role];
  const bad = scopeViolations({
    role, files, include, exclude,
    protectedPaths: CFG.protectedPaths,
    acceptance: ACCEPTANCE_FILE,
    foreignOnly,
  });
  if (bad.length) {
    die(`Refused: ${role} may not change these files:\n  ${bad.join('\n  ')}\n\nAllowed: ${include.join(', ')}\nProtected: ${CFG.protectedPaths.join(', ')}`);
  }
}

/** Is `sha` an ancestor of `ref`? */
function reachableFrom(sha, ref, cwd) {
  return !git(['merge-base', '--is-ancestor', sha, ref], cwd, { allowFail: true }).failed;
}

/** Every commit after `base`, with the paths each one changed. */
function commitsInRange(base, cwd) {
  return git(['log', '--format=%H', `${base}..HEAD`], cwd).split('\n').filter(Boolean).map((sha) => ({
    sha,
    files: git(['diff-tree', '--no-commit-id', '--name-only', '-r', sha], cwd).split('\n').filter(Boolean),
  }));
}

/** The branch tip the orchestrator handed `role` when it took this round's turn, from its own record. */
function turnBaseFor(task, role) {
  const entry = (task.history || [])
    .filter((e) => e.event === 'turn-started' && e.role === role && e.round === task.round)
    .pop();
  return (entry && entry.branchHead) || null;
}

/**
 * A-042 (the operator, 2026-12-07 19:39): which of this round's commits are the submitting role's own,
 * and which excluded paths arrived from the other side.
 *
 * The record is the orchestrator's own, never the git author field. Two facts decide it: the branch tip
 * the orchestrator handed this role when its turn started (task.history, written by cmdTurn), and
 * reachability from the other role's branch or from the integration branch. A commit this branch
 * received by merge is not this role's edit; a commit that exists only on this branch is, whatever its
 * author string says. `5f8b882` and `0e9104e` are the case that made this necessary: the reviewer made
 * them, they reached the architect's branch by merge, and the whole-diff check refused them to the
 * architect for existing.
 *
 * @returns {{commits: {sha: string, files: string[], foreign: boolean}[], ownEdits: {sha: string, files: string[]}[],
 *   foreignOnly: Set<string>}} `foreignOnly` holds the excluded paths no commit of this role's own touched
 */
function roundAttribution(role, task, wt) {
  const otherRole = ROLE_NAMES.find((r) => r !== role);
  const mergeBase = git(['merge-base', 'HEAD', INTEGRATION], wt, { allowFail: true });
  const ownBase = turnBaseFor(task, role) || (typeof mergeBase === 'string' ? mergeBase.trim() : '') || INTEGRATION;
  // A-045: two records the operator can supply that git alone cannot. An approvals entry may name commits
  // outright - his authorisation of a specific commit, sha by sha, never a standing rule - and every turn now
  // ends by recording the branch tip it ended at, so a fast-forward merge cannot leave the other side's work on
  // this line with nothing to attribute it by.
  const approvals = readJson(APPROVALS_PATH, { approvals: [] });
  const authorised = new Set(approvals.approvals.flatMap((entry) => entry.commits || []));
  const endedHeads = (task.history || [])
    .filter((e) => e.event === 'turn-ended' && e.role === otherRole && e.branchHead)
    .map((e) => e.branchHead);
  const otherRefs = [turnBaseFor(task, otherRole), ...endedHeads, `origin/${CFG.roles[otherRole].branch}`, CFG.roles[otherRole].branch]
    .filter(Boolean)
    .map((ref) => revParseOrNull(ref, wt))
    .filter(Boolean);
  const commits = commitsInRange(ownBase, wt).reverse().map((commit) => ({
    ...commit,
    foreign: authorised.has(commit.sha)
      || reachableFrom(commit.sha, INTEGRATION, wt)
      || otherRefs.some((ref) => reachableFrom(commit.sha, ref, wt)),
  }));
  const exclude = CFG.roles[role].exclude;
  const ownEdits = ownExcludedEdits({ commits, exclude });
  const ownTouched = new Set(ownEdits.flatMap((edit) => edit.files));
  const foreignOnly = new Set(commits.filter((c) => c.foreign).flatMap((c) => c.files)
    .filter((file) => inAny(exclude, file) && !ownTouched.has(file)));
  return { commits, ownEdits, foreignOnly, base: ownBase };
}
function assertNotDestructive(files) {
  const deleted = files.filter((f) => f.status === 'D');
  if (!deleted.length) return;
  const approvals = readJson(APPROVALS_PATH, { approvals: [] });
  const ok = new Set(approvals.approvals.flatMap((a) => a.paths));
  const bad = deleted.map((d) => d.file).filter((f) => !ok.has(f));
  if (bad.length) {
    die(`Refused: this turn deletes tracked files, which needs the user's explicit approval:\n  ${bad.join('\n  ')}\n\n` +
      `Nothing is deleted automatically. Ask the human; if they approve, record it in loop/state/approvals.json.`);
  }
}

/* -------------------------------------------------------------- artifacts
 * Every reader takes the checkout it should read from. The artifacts of a turn live in the
 * worktree of the role that wrote them, until the orchestrator lands them on main.
 */

const VERDICT_RX = /^Verdict:\s*(APPROVE|REJECT)\s*$/im;
const fieldRx = (n) => new RegExp(`^${n}:\\s*(.+)$`, 'im');

function readReview(taskId, round, suffix = '', base = ROOT) {
  const dir = taskPath(base, taskId, 'reviews');
  if (!fs.existsSync(dir)) return null;
  const names = fs.readdirSync(dir).filter((f) => f.endsWith('.md'))
    .map((f) => ({ f, m: /^R-(\d+)/.exec(f) }))
    .filter((x) => x.m && Number(x.m[1]) === round)
    .map((x) => x.f)
    .filter((f) => (suffix ? f.includes(suffix) : !f.includes('-plan')));
  if (!names.length) return null;
  const file = path.join(dir, names.sort().pop());
  const text = fs.readFileSync(file, 'utf8');
  const v = VERDICT_RX.exec(text);
  return { file: path.relative(ROOT, file), text, verdict: v ? v[1].toUpperCase() : null };
}

function readObjections(taskId, base = ROOT) {
  const dir = taskPath(base, taskId, 'objections');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const get = (n) => { const m = fieldRx(n).exec(text); return m ? m[1].trim() : ''; };
    return {
      file: `loop/tasks/${taskId}/objections/${f}`,
      status: (get('Status') || 'UNKNOWN').toUpperCase(),
      severity: (get('Severity') || 'major').toLowerCase(),
      // Main's rule of 2026-12-07 20:16: a CARRIED objection names the task that does the work, and the name
      // is a literal line the orchestrator can check against the board.
      carriedBy: (() => { const m = /^Carried by:\s*([^\s]+)/im.exec(text); return m ? m[1].trim() : ''; })(),
      reason: get('Reason'), evidence: get('Evidence'), fix: get('Proposed fix'),
      hasResponse: /^## Architect response/im.test(text),
    };
  });
}

function readAcceptance(taskId, base = ROOT) {
  const text = readText(taskPath(base, taskId, 'acceptance.md'));
  if (!text) return { exists: false, total: 0, checked: 0, unchecked: [] };
  const boxes = [...text.matchAll(/^\s*-\s*\[( |x|X)\]\s*(.+)$/gm)].map((m) => ({ done: m[1].toLowerCase() === 'x', label: m[2].trim() }));
  return { exists: true, total: boxes.length, checked: boxes.filter((b) => b.done).length, unchecked: boxes.filter((b) => !b.done).map((b) => b.label) };
}

const readPlan = (id, base = ROOT) => readText(taskPath(base, id, 'plan.md'));
const readTask = (id, base = ROOT) => readText(taskPath(base, id, 'task.md'));

/* ---------------------------------------------------------------- briefs */

function briefFor(role, task, board) {
  const cfg = CFG.roles[role];
  const wt = path.join(ROOT, cfg.worktree);
  const base = fs.existsSync(wt) ? wt : ROOT;
  const acc = readAcceptance(task.id, base);
  const open = readObjections(task.id, base).filter((o) => o.status === 'OPEN');
  const planReview = readReview(task.id, task.round, '-plan', base);
  const codeReview = readReview(task.id, task.round, '', base);
  const L = [];
  L.push(`# Turn brief - ${cfg.display}`);
  L.push('');
  L.push(`Task: ${task.id}    State: ${task.state}    Round: ${task.round} / ${CFG.maxRounds}    Run: ${board.run}`);
  L.push(`Worktree: ${cfg.worktree}   branch: ${cfg.branch}`);
  L.push('');
  L.push('## Your write scope');
  L.push(cfg.include.map((p) => `  - ${p}`).join('\n'));
  L.push(`  Nothing else. Protected: ${CFG.protectedPaths.join(', ')}`);
  L.push('');
  L.push('## The task');
  L.push((readTask(task.id, base) || '(missing task.md)').trim());
  L.push('');
  L.push('## Acceptance criteria - fixed by the requester, you may not edit them');
  L.push(acc.exists
    ? (acc.unchecked.length ? `  ${acc.checked}/${acc.total} checked. Unchecked:\n${acc.unchecked.map((u) => `    [ ] ${u}`).join('\n')}` : `  all ${acc.total} checked`)
    : '  (missing acceptance.md)');
  L.push('');
  L.push('## What this turn must produce');

  const t = task.state;
  if (t === 'PLAN') {
    L.push(`  1. loop/tasks/${task.id}/plan.md - understanding, approach, decisions, test plan, acceptance mapping, risks.`);
    L.push(`  2. One loop/tasks/${task.id}/decisions/D-00N.md per choice a reviewer could dispute.`);
    L.push('  3. Commit on your branch, then: node loop/orchestrator.mjs submit architect --message "..."');
    L.push('  No code yet. The plan is reviewed before any implementation.');
  } else if (t === 'PLAN_REVIEW') {
    L.push('  1. Read at the current commit: plan.md, decisions/, task.md, acceptance.md, then '
      + 'docs/design/game-design.md and docs/protocol/ai-to-ai-loop-spec.md - not from memory.');
    L.push(`  2. loop/tasks/${task.id}/reviews/R-${task.round}-plan.md with "Verdict: APPROVE" or "Verdict: REJECT".`);
    L.push('  3. If REJECT: one objection file per finding, with Reason / Evidence / Proposed fix.');
    L.push('  4. Commit on your branch, then: node loop/orchestrator.mjs submit reviewer --message "..."');
    L.push('  No acceptance box is ticked at this stage: there is no code yet.');
  } else if (t === 'IMPLEMENTING' || t === 'CHANGES_REQUESTED') {
    L.push('  1. Answer every OPEN objection in its own file under "## Architect response", with evidence.');
    L.push('  2. Write the code and the tests that prove each acceptance criterion.');
    L.push(`  3. ${GATE_CMD} must be green before you submit - submit runs it again.`);
    L.push('  4. Commit, then: node loop/orchestrator.mjs submit architect --message "..."');
  } else if (t === 'REVIEW') {
    L.push(`  1. Run the gate yourself: ${GATE_CMD}. A failing gate is an automatic rejection.`);
    L.push(`  2. Read the diff: git diff ${(task.reviewBase || task.candidate || INTEGRATION).slice(0, 10)}...HEAD -- src/ tests/`);
    L.push('  3. Write adversarial tests in tests/adversarial/ that try to break it.');
    L.push('  4. Verify each acceptance criterion and tick the boxes in acceptance.md that you verified.');
    L.push(`  5. loop/tasks/${task.id}/reviews/R-${task.round}.md with a verdict line and evidence.`);
    L.push('  6. Commit, then: node loop/orchestrator.mjs submit reviewer --message "..."');
    L.push('  An APPROVE is refused while any objection is OPEN, the gate fails, or a box is unticked.');
  }
  L.push('');
  if (open.length) {
    L.push(`## Open objections (${open.length}) - the priority`);
    for (const o of open) L.push(`  - ${o.file} [${o.severity}] ${o.reason || '(no reason recorded)'}`);
    L.push('');
  }
  if (t === 'PLAN_REVIEW' && planReview) L.push(`Last plan review: ${planReview.verdict} (${planReview.file})`, '');
  if (t === 'REVIEW' && codeReview) L.push(`Last review this round: ${codeReview.verdict} (${codeReview.file})`, '');
  L.push(`Candidate under review: ${task.candidate ? task.candidate.slice(0, 10) : '(none yet)'}`);
  return L.join('\n');
}

/* -------------------------------------------------------------- commands */

function cmdInit() {
  for (const role of ROLE_NAMES) {
    const { branch, worktree, display } = CFG.roles[role];
    const wt = path.join(ROOT, worktree);
    if (!revParseOrNull(`refs/heads/${branch}`)) {
      const remote = revParseOrNull(`refs/remotes/origin/${branch}`);
      git(['branch', branch, remote || INTEGRATION]);
    }
    if (!fs.existsSync(wt)) {
      fs.mkdirSync(path.dirname(wt), { recursive: true });
      git(['worktree', 'add', wt, branch]);
      console.log(`created ${worktree} on ${branch}`);
    } else console.log(`${worktree} already exists`);
    // A fresh sandbox has no identity; commits must be attributable to the role.
    git(['config', 'user.name', display], wt, { allowFail: true });
    git(['config', 'user.email', `${role}@territory-frontier.local`], wt, { allowFail: true });
  }
  git(['config', 'user.name', 'orchestrator'], ROOT, { allowFail: true });
  git(['config', 'user.email', 'orchestrator@territory-frontier.local'], ROOT, { allowFail: true });
  loadBoard();
  console.log(`board: ${path.relative(ROOT, BOARD_PATH)}`);
}

function cmdStatus() {
  // The board a reader sees must be the board origin holds: every landing makes every other checkout stale by
  // construction, and a worktree that predates a landing reports the previous state (the architect read REVIEW at
  // 08:45 for a task that landed at 08:09). `syncFromOrigin` is the same call the turn path makes, so `status`
  // refuses rather than prints when this checkout holds loop state origin does not carry.
  const synced = syncFromOrigin();
  const board = loadBoard();
  const locks = loadLocks();
  console.log(`Run ${board.run}   integration: ${INTEGRATION}   round cap: ${CFG.maxRounds}`);
  const boardAt = synced ? revParseOrNull(`refs/remotes/origin/${INTEGRATION}`) : null;
  console.log(`board read from: ${boardAt ? `origin/${INTEGRATION} @ ${boardAt.slice(0, 10)}` : 'this checkout (no usable origin)'}`);
  console.log('');
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`${pad('TASK', 26)}${pad('STATE', 20)}${pad('ROUND', 8)}${pad('TURN', 12)}CANDIDATE`);
  for (const id of Object.keys(board.tasks).sort()) {
    const t = board.tasks[id];
    console.log(`${pad(id, 26)}${pad(t.state, 20)}${pad(`${t.round}/${CFG.maxRounds}`, 8)}${pad(roleOwner(t.state) || '-', 12)}${t.candidate ? t.candidate.slice(0, 10) : '-'}`);
  }
  console.log('');
  console.log(`lock: ${lockHeld(locks) ? `${locks.holder} on ${locks.task} until ${locks.expiresAt}` : 'free'}`);
  const open = Object.values(board.tasks).flatMap((t) => readObjections(t.id).filter((o) => o.status === 'OPEN').map((o) => ({ t: t.id, o })));
  console.log(`open objections: ${open.length}`);
  for (const { t, o } of open) console.log(`  ${t}  ${o.file}  [${o.severity}]`);
  for (const id of Object.keys(board.tasks).sort()) {
    const acc = readAcceptance(id);
    console.log(`acceptance ${id}: ${acc.checked}/${acc.total}`);
  }
}

function cmdNext() {
  // Same reason as `cmdStatus`: `next` names the turn, so it must read the board origin holds and not this
  // checkout's copy of it.
  syncFromOrigin();
  const board = loadBoard();
  const task = activeTask(board);
  const role = roleOwner(task.state);
  if (!role) {
    console.log(`role=none task=${task.id} state=${task.state} - a human acts now (loop/tasks/${task.id}/escalation.md)`);
    return;
  }
  console.log(`role=${role} task=${task.id} state=${task.state} round=${task.round}`);
  console.log(`wake ${role} with: node loop/orchestrator.mjs turn ${role}`);
}

function cmdPacket(role) {
  if (!CFG.roles[role]) die(`Unknown role "${role}".`);
  const board = loadBoard();
  const task = activeTask(board, role);
  const owner = roleOwner(task.state);
  const acc = readAcceptance(task.id);
  const remote = git(['config', '--get', 'remote.origin.url'], ROOT, { allowFail: true });
  const url = remote.failed ? '(no origin remote)' : remote.trim();
  const L = [];
  L.push(`# Turn packet - ${CFG.roles[role].display}`);
  L.push('');
  L.push(`Repository: ${url}`);
  L.push(`Task: ${task.id}`);
  L.push(`State: ${task.state}   Round: ${task.round} of ${CFG.maxRounds}   Run: ${board.run}`);
  L.push(`On turn: ${owner || 'nobody'}`);
  L.push(`Integration branch: ${INTEGRATION}`);
  if (task.candidate) L.push(`Commit under review: ${task.candidate}  (branch ${CFG.roles.architect.branch}, pushed)`);
  L.push(`Your role definition: docs/protocol/roles/${role}.md - read it before anything else.`);
  L.push('');
  L.push('## Set up, in your own sandbox');
  L.push('```');
  L.push(`git clone ${url} territory-frontier && cd territory-frontier`);
  L.push('node loop/orchestrator.mjs init');
  L.push(`node loop/orchestrator.mjs turn ${role}       # refuses if the board says it is not your turn`);
  L.push('```');
  L.push('');
  L.push('## The gate - the only way anything is called done');
  L.push('```');
  L.push(`${CFG.gate.command} ${CFG.gate.args.join(' ')}`);
  L.push('```');
  L.push('');
  L.push('## Acceptance criteria you must verify one by one');
  const accLines = (readText(taskPath(ROOT, task.id, 'acceptance.md')) || '').split('\n');
  for (let i = 0; i < accLines.length; i += 1) {
    if (!/^\s*-\s*\[/.test(accLines[i])) continue;
    const block = [accLines[i].trim().replace(/^-\s*/, '')];
    while (i + 1 < accLines.length && /^\s{4,}\S/.test(accLines[i + 1]) && !/^\s*-\s*\[/.test(accLines[i + 1])) {
      block.push(accLines[++i].trim());
    }
    L.push('  - ' + block.join(' '));
  }
  L.push('');
  L.push(`(${acc.checked} of ${acc.total} currently ticked.)`);
  L.push('');
  L.push('## What to send back');
  L.push('  - the review file path and the verdict line (APPROVE or REJECT)');
  L.push('  - the gate summary from your own run (pass/fail counts)');
  L.push('  - for a rejection: each objection file, its Reason, Evidence and Proposed fix');
  L.push('  - the commit you reviewed');
  console.log(L.join('\n'));
}

function cmdTurn(role, taskId = null) {
  if (!CFG.roles[role]) die(`Unknown role "${role}". Roles: ${ROLE_NAMES.join(', ')}`);
  loopSelfCheck();
  syncFromOrigin();

  const board = loadBoard();
  const picked = pickTaskForRole({
    tasks: board.tasks, role, ownerOf: roleOwner, taskId,
  });
  if (picked.error) die(picked.error);
  const task = board.tasks[picked.id];
  // A-120: a round on a task whose criteria cannot be parsed can never be accepted, so it is not started.
  const criteriaProblem = acceptanceCriteriaProblem(task.id);
  if (criteriaProblem) die(criteriaProblem);
  const owner = roleOwner(task.state);
  if (owner !== role) {
    die(`Refused: it is not ${role}'s turn.\nTask ${task.id} is ${task.state}; the turn belongs to ${owner || 'nobody (a human decides)'}.`);
  }
  const locks = loadLocks();
  if (lockHeld(locks) && locks.holder !== role) die(`Refused: ${locks.holder} holds the write lock on ${locks.task} until ${locks.expiresAt}. One agent at a time.`);

  const { worktree, branch } = CFG.roles[role];
  const wt = path.join(ROOT, worktree);
  if (!fs.existsSync(wt)) die(`Worktree ${worktree} is missing. Run: node loop/orchestrator.mjs init`);

  if (!revParseOrNull(`refs/heads/${branch}`)) {
    const remote = revParseOrNull(`refs/remotes/origin/${branch}`);
    git(['branch', branch, remote || INTEGRATION]);
  }
  git(['checkout', '-q', branch], wt);
  const sync = git(['merge', '--no-edit', INTEGRATION], wt, { allowFail: true });
  if (sync.failed) {
    // Two branches that both add the same artifact (an objection file, a plan section) conflict
    // add/add on every round, even when the content is identical. Main is the reviewed truth for
    // artifacts, so take main's copy of those paths and leave the role's own work alone. A
    // conflict anywhere else is still fatal: that is code, and a human has to look at it.
    const unmerged = git(['diff', '--name-only', '--diff-filter=U'], wt, { allowFail: true });
    const files = (typeof unmerged === 'string' ? unmerged : '').trim().split('\n').filter(Boolean);
    const artifact = /^loop\/tasks\/[^/]+\/(plan\.md|decisions\/|objections\/|reviews\/|acceptance\.md)/;
    const hard = files.filter((f) => !artifact.test(f) && !f.startsWith('agents/'));
    if (!files.length || hard.length) {
      git(['merge', '--abort'], wt, { allowFail: true });
      die(`Refused: could not sync ${branch} with ${INTEGRATION}:\n${sync.out}\n` +
        `Resolve it by hand; the orchestrator will not run a turn on a conflicted worktree.`);
    }
    for (const f of files) git(['checkout', '--theirs', '--', f], wt, { allowFail: true });
    git(['add', '--', ...files], wt);
    const done = git(['-c', 'user.name=orchestrator', '-c', 'user.email=orchestrator@territory-frontier.local',
      'commit', '-q', '--no-edit'], wt, { allowFail: true });
    if (done.failed) die(`Refused: could not finish the artifact-only sync merge of ${INTEGRATION} into ${branch}:\n${done.out}`);
    console.log(`sync: ${INTEGRATION} merged into ${branch}; ${files.length} artifact conflict(s) resolved to ${INTEGRATION}'s copy: ${files.join(', ')}`);
  }

  if (role === 'reviewer') {
    if (task.state === 'REVIEW' && task.candidate) {
      const c = git(['merge', '--no-edit', '-m', `loop: sync candidate ${task.candidate.slice(0, 10)} into the review worktree`, task.candidate], wt, { allowFail: true });
      if (c.failed) die(`Refused: could not bring the candidate into ${worktree}:\n${c.out}`);
      // The review base is this commit, not the candidate: the candidate was merged onto a main
      // that may already have moved, so everything after this HEAD is the reviewer's own work
      // whatever main did meanwhile. It is the one base that stays right across rounds.
      task.reviewBase = git(['rev-parse', 'HEAD'], wt).trim();
      task.history.push({ at: nowIso(), event: 'review-base', base: task.reviewBase, candidate: task.candidate });
    } else {
      // A plan review has no candidate to merge: the plan is already on the integration branch,
      // so the base is the integration branch itself.
      task.reviewBase = null;
    }
  }

  const expiresAt = new Date(Date.now() + LOCK_MINUTES * 60 * 1000).toISOString();
  writeJson(LOCKS_PATH, { holder: role, task: task.id, acquiredAt: nowIso(), expiresAt });
  // A-042: the tip handed to the role is the orchestrator's own record of where this turn began, and the
  // scope check reads it instead of the git author field.
  task.history.push({ at: nowIso(), event: 'turn-started', role, state: task.state, round: task.round,
    branchHead: git(['rev-parse', 'HEAD'], wt).trim() });
  saveBoard(board);
  commitState(`loop(${task.id}): ${role} took the turn (${task.state}, round ${task.round})`);
  pushUp([INTEGRATION]);

  console.log(briefFor(role, task, board));
  console.log('');
  console.log('---');
  console.log(`Lock taken until ${expiresAt}. Work only inside ${worktree}.`);
}

function cmdRelease(role) {
  const l = loadLocks();
  if (l.holder !== role) die(`Refused: ${role} does not hold the lock (holder: ${l.holder || 'none'}).`);
  clearLock();
  commitState(`loop: ${role} released the turn`);
  pushUp([INTEGRATION]);
  console.log(`Lock released by ${role}.`);
}

/**
 * Revise a submission that is already in review, while the reviewer has not started its turn on it.
 *
 * T-013 lost a whole round to the gap this closes (O-2): a plan correction was ready on the branch but
 * PLAN_REVIEW has no verb to resubmit, so the reviewer kept reading the stale candidate and the correction
 * could only land after a rejection. The owner asked for the verb on 2026-12-07 at 13:50.
 *
 * What it may do is narrow on purpose: the role that submitted may move the candidate to a new commit of
 * its own, the state does not change, the superseded candidate is recorded in the history with the message
 * that says what the revision corrects, and the gate runs on the new commit before it becomes the candidate.
 * Once the reviewer has taken its round turn, nothing may move: it has read a candidate, and that candidate
 * is what it will judge.
 */
function cmdRevise(role, opts) {
  if (!CFG.roles[role]) die(`Unknown role "${role}".`);
  if (role !== 'architect') {
    die(`Refused: only the architect revises its own submission; the ${role} answers with a verdict.`);
  }
  syncFromOrigin();

  const board = loadBoard();
  const task = activeTask(board, role, typeof opts.task === 'string' ? opts.task : null);
  if (task.state !== 'PLAN_REVIEW' && task.state !== 'REVIEW') {
    die(`Refused: ${task.id} is ${task.state}; a revision is only for a submission awaiting review.`);
  }

  const reviewerStarted = (task.history || []).some((entry) => entry.event === 'turn-started'
    && entry.role === 'reviewer' && entry.round === task.round && entry.state === task.state);
  if (reviewerStarted) {
    die(`Refused: the reviewer has already taken its round ${task.round} turn on this submission.\n`
      + 'It has read a candidate and that candidate is what it will judge; moving it now would move the ground\n'
      + 'under a review in progress. Answer the verdict instead.');
  }

  const message = (opts.message || '').trim();
  if (!message) die('Refused: --message is required. It says what the revision corrects, and the record keeps it.');

  const { worktree } = CFG.roles[role];
  const wt = path.join(ROOT, worktree);
  const dirty = git(['status', '--porcelain'], wt).trim();
  if (dirty) die(`Refused: uncommitted changes in ${worktree}:\n${dirty}\nCommit first - the other side reads commits, not your working directory.`);

  const head = git(['rev-parse', 'HEAD'], wt).trim();
  if (head === task.candidate) die(`Refused: the branch is at the candidate ${task.candidate.slice(0, 10)} already; there is nothing to revise.`);

  const authorEmail = git(['log', '-1', '--format=%ae', 'HEAD'], wt).trim();
  const expectedEmail = `${role}@territory-frontier.local`;
  if (authorEmail !== expectedEmail) {
    die(`Refused: the commit being submitted is authored by ${authorEmail}, not ${expectedEmail}.\n`
      + `Only the ${role} can revise the ${role}'s own submission.`);
  }

  // The diff base is the integration branch, not the candidate: a plan is landed on main when it is
  // submitted, and the branch carries main's state commits too, so comparing against the candidate would
  // report the orchestrator's own state files as the architect's changes. Same rule as submit's.
  const files = changedFiles(wt, INTEGRATION);
  if (!files.length) die(`Refused: nothing changed since ${INTEGRATION}. A revision has to change something.`);
  const reviseAttribution = roundAttribution(role, task, wt);
  const reviseSurviving = netExcludedEdits({
    role, files, commits: reviseAttribution.commits, base: reviseAttribution.base,
    exclude: CFG.roles[role].exclude,
    read: (rev, file) => { const r = git(['show', `${rev}:${file}`], wt, { allowFail: true }); return typeof r === 'string' ? r : null; },
  });
  const reviseCleared = new Set(files.map((f) => f.file)
    .filter((file) => inAny(CFG.roles[role].exclude, file) && !reviseSurviving.some((e) => e.file === file)));
  assertScope(role, files, reviseCleared);
  assertNotDestructive(files);

  const gate = runGate(wt, task.id, `gate-r${task.round}-${role}-revise`);
  if (!gate.ok) {
    task.history.push({ at: nowIso(), event: 'gate-failed', role, state: task.state, round: task.round, summary: gate.summary });
    saveBoard(board);
    commitState(`loop(${task.id}): ${role} revision gate FAIL`);
    pushUp([INTEGRATION]);
    console.log(`FAIL ${gate.summary} -> ${gate.logRel}`);
    process.stdout.write(gate.out.split('\n').slice(-40).join('\n') + '\n');
    process.exitCode = 1;
    return;
  }

  const superseded = task.candidate;
  task.history.push({
    at: nowIso(),
    event: 'revision-superseded',
    role,
    state: task.state,
    round: task.round,
    candidate: superseded,
    replacement: head,
    message,
  });
  task.candidate = head;
  task.gate = { status: 'PASS', at: nowIso(), log: gate.logRel, summary: gate.summary, round: task.round, role };
  saveBoard(board);
  commitState(`loop(${task.id}): ${role} revised the candidate in ${task.state} (${head.slice(0, 10)})`);
  pushUp([INTEGRATION]);

  console.log(`Revised: ${task.id} candidate ${head.slice(0, 10)}, superseding ${superseded.slice(0, 10)} (recorded).`);
  console.log(`state: ${task.state} round ${task.round} - turn ${roleOwner(task.state) || 'the owner'}`);
  console.log(`gate: PASS ${gate.summary} -> ${gate.logRel}`);
}

function cmdSubmit(role, opts) {
  if (!CFG.roles[role]) die(`Unknown role "${role}".`);
  syncFromOrigin();
  beginIntegrationTransaction();

  const board = loadBoard();
  const task = activeTask(board, role, typeof opts.task === 'string' ? opts.task : null);
  const owner = roleOwner(task.state);
  if (owner !== role) die(`Refused: ${role} has nothing to submit; ${task.id} is ${task.state} and belongs to ${owner || 'a human'}.`);
  // A-120: the same check as at registration and at the turn, before anything is written.
  const criteriaProblem = acceptanceCriteriaProblem(task.id);
  if (criteriaProblem) die(criteriaProblem);
  // A-124: a plan names the files its round will write, and they must be paths this role could commit.
  const planProblem = planScopeProblem(role, task);
  if (planProblem) die(planProblem);

  const message = (opts.message || '').trim();
  if (!message) die('Refused: --message is required. It is the line the other side and the transcript will read.');

  const { worktree, branch } = CFG.roles[role];
  const wt = path.join(ROOT, worktree);

  const dirty = git(['status', '--porcelain'], wt).trim();
  if (dirty) die(`Refused: uncommitted changes in ${worktree}:\n${dirty}\nCommit first - the other side reads commits, not your working directory.`);

  const head = git(['rev-parse', 'HEAD'], wt).trim();

  // One agent cannot submit for the other. The commit being submitted must be authored by the
  // role that is on turn, so an operator cannot land the other side's verdict on its behalf.
  const authorEmail = git(['log', '-1', '--format=%ae', 'HEAD'], wt).trim();
  const expectedEmail = `${role}@territory-frontier.local`;
  if (authorEmail !== expectedEmail) {
    die(`Refused: the commit being submitted is authored by ${authorEmail}, not ${expectedEmail}.\n` +
      `Only the ${role} can submit the ${role}'s turn. If the other role's submit is refused, that is for the\n` +
      `orchestrator's operator to fix and for that role to resubmit - not for this role to land on its behalf.`);
  }

  // The diff base is the commit the reviewer's turn created when it synced the candidate into its
  // worktree (task.reviewBase). Everything after it is the reviewer's own work, whatever the
  // integration branch did meanwhile - which is why the candidate and the integration branch are
  // both wrong as a base at a code review. A plan review, or a board written before reviewBase
  // existed, falls back to the integration branch.
  const reviewBaseUsable = role === 'reviewer' && !!task.reviewBase
    && !git(['merge-base', '--is-ancestor', task.reviewBase, 'HEAD'], wt, { allowFail: true }).failed;
  const diffBase = reviewBaseUsable ? task.reviewBase : INTEGRATION;
  const files = changedFiles(wt, diffBase);
  if (!files.length) die(`Refused: nothing changed since ${diffBase.slice(0, 10)}. An empty turn is not a turn.`);
  // A-042: the excluded paths are decided per commit and per agent, from the orchestrator's own record of
  // who ran what - not from the round's whole diff and not from the git author field.
  const attribution = roundAttribution(role, task, wt);
  if (attribution.ownEdits.length) {
    console.log(`scope: ${attribution.ownEdits.length} commit(s) of ${role}'s own touch an excluded path: `
      + attribution.ownEdits.map((e) => `${e.sha.slice(0, 10)} (${e.files.join(', ')})`).join('; '));
  }
  // A-046: what is refused is a surviving byte, not a commit in the log. Each excluded path is compared at the tip
  // with the same path at the last commit that touched it outside this role's authorship.
  const surviving = netExcludedEdits({
    role,
    files,
    commits: attribution.commits,
    base: attribution.base,
    exclude: CFG.roles[role].exclude,
    read: (rev, file) => {
      const r = git(['show', `${rev}:${file}`], wt, { allowFail: true });
      return typeof r === 'string' ? r : null;
    },
  });
  const cleared = new Set(files.map((f) => f.file)
    .filter((file) => inAny(CFG.roles[role].exclude, file) && !surviving.some((e) => e.file === file)));
  for (const entry of surviving) {
    console.log(`scope: ${entry.file} carries ${role}'s own work since ${entry.from.slice(0, 10)}`);
  }
  assertScope(role, files, cleared);
  assertNotDestructive(files);

  // L-2: the role that does the work may not write what the Reviewer owns on an objection - its
  // Status and its Severity. Both are parsed out of the objection's header at the diff base and at
  // HEAD and compared, so a reformatted line is not a change and a change cannot hide behind
  // reformatting. Answering under "## Architect response" is outside the header and passes.
  if (refusesReviewerFieldEdits(role)) {
    const entries = files
      .filter((f) => OBJECTION_FILE.test(f.file))
      .map((f) => {
        const base = git(['show', `${diffBase}:${f.file}`], wt, { allowFail: true });
        const head = git(['show', `HEAD:${f.file}`], wt, { allowFail: true });
        return {
          file: f.file,
          before: typeof base === 'string' ? base : '',
          after: typeof head === 'string' ? head : '',
        };
      });
    const changed = objectionFieldChanges(entries);
    const strayed = objectionStrayFields(entries);
    if (changed.length || strayed.length) {
      die(`Refused: ${role} may not change what the Reviewer owns in an objection:\n`
        + [...changed.map((entry) => `  ${entry.file}   (${entry.fields.join(', ')})`),
          ...strayed.map((entry) => `  ${entry.file}   (written in the body: ${entry.stray.join(', ')})`)].join('\n')
        + `\n\n${REVIEWER_REFUSAL}. Answer under "## Architect response" and leave the header alone - `
        + 'the fields belong in the header, and a second copy in the body is refused whether or not it changes one.');
    }
  }

  // O-2: acceptance.md's words are the requester's, and a tick is the only change a role may make.
  // The criteria are parsed out of the diff base and HEAD and compared, so a reword, an addition,
  // a removal or a reordering is refused for both roles while a box flipping passes. A wording
  // change is an orchestrator: commit, which is inside the diff base and so never in a role's diff.
  if (refusesCriterionEdits(role)) {
    const entries = files
      .filter((f) => ACCEPTANCE_FILE.test(f.file))
      .map((f) => {
        const base = git(['show', `${diffBase}:${f.file}`], wt, { allowFail: true });
        const head = git(['show', `HEAD:${f.file}`], wt, { allowFail: true });
        return {
          file: f.file,
          before: typeof base === 'string' ? base : '',
          after: typeof head === 'string' ? head : '',
        };
      });
    const changed = acceptanceFileChanges(entries);
    if (changed.length) {
      die(`Refused: ${role} may not change the words of acceptance criteria:\n`
        + changed.map((entry) => `  ${entry.file}   (${entry.summary})`).join('\n')
        + `\n\n${ACCEPTANCE_REFUSAL}. Ticking a box is the one change this file takes from a role;`
        + ` a wording change is an orchestrator: commit, which the operator lands.`);
    }
  }

  const before = task.state;
  let gateNote = 'not run';
  let verdictNote = '';
  // A plan stage runs no gate, so the record from an earlier round must not survive it: a stored PASS from another
  // round is read as this round's and is worse than no field at all. The old record is kept here only so the turn can
  // print it as history - "no gate this round (previous: ...)" - and never as this round's verdict.
  const previousGate = task.gate ? { ...task.gate } : null;
  const noGateThisRound = previousGate
    ? `no gate this round (previous: ${previousGate.status} ${previousGate.summary || ''} at ${previousGate.at})`
    : 'no gate this round';
  // The reviewer's own gate, kept in this scope: the skip below needs its summary and its log, and the gate
  // itself is declared inside the reviewer branch.
  let reviewerGate = null;

  if (role === 'architect') {
    if (!readPlan(task.id, wt)) die(`Refused: loop/tasks/${task.id}/plan.md is missing in your worktree.`);
    const returningToPlan = task.state === 'CHANGES_REQUESTED' && task.returnTo === 'PLAN_REVIEW';

    if (task.state === 'PLAN' || returningToPlan) {
      task.state = 'PLAN_REVIEW';
      task.candidate = head;
      if (previousGate) task.history.push({ at: nowIso(), event: 'gate-cleared', role, round: task.round, state: task.state, dropped: previousGate });
      task.gate = null;
      gateNote = noGateThisRound;
      const landed = landPaths(head, [
        `loop/tasks/${task.id}/plan.md`,
        `loop/tasks/${task.id}/decisions`,
        `loop/tasks/${task.id}/objections`,
      ], `loop(${task.id}): plan submitted (round ${task.round})\n\n${message}`);
      gateNote += ` | landed: ${landed.join(', ') || 'nothing new'}`;
    } else {
      const tests = files.filter((f) => f.file.startsWith('tests/') && f.status !== 'D');
      if (!tests.length) die('Refused: no test file changed. Code does not leave IMPLEMENTING without tests.');
      const unanswered = readObjections(task.id, wt).filter((o) => o.status === 'OPEN' && !o.hasResponse);
      if (unanswered.length) {
        die(`Refused: still OPEN with no Architect response:\n  ${unanswered.map((o) => o.file).join('\n  ')}\nAnswer each one under "## Architect response" first.`);
      }
      // Main's order after a red integration branch shipped for nine minutes (6326b8b to 7f19a13): a code round
      // does not land on a main whose own gate fails. This runs the full gate on the integration checkout before
      // the round's work is merged into it, under the label the reviewer's turn looks for, so a main that has not
      // moved is gated once and reused rather than twice.
      const mainGate = runGate(ROOT, task.id, `gate-r${task.round}-main`);
      if (!mainGate.ok) {
        task.history.push({ at: nowIso(), event: 'integration-red', role, state: task.state, summary: mainGate.summary });
        saveBoard(board);
        commitState(`loop(${task.id}): the integration branch is red, so round ${task.round} did not land`);
        pushUp([INTEGRATION]);
        die(`Refused: the integration branch is red (${mainGate.logRel}, ${mainGate.summary}).\n`
          + 'Nothing lands on a red main. The integration branch is the operator\'s to fix - a failing test there is\n'
          + 'an orchestrator: commit, not a role\'s - and the round can be submitted again once it is green.\n\n'
          + mainGate.out.split('\n').slice(-40).join('\n'));
      }
      const gate = runGate(wt, task.id, `gate-r${task.round}-architect`);
      task.gate = { status: gate.ok ? 'PASS' : 'FAIL', at: nowIso(), log: gate.logRel, summary: gate.summary, round: task.round, role };
      if (!gate.ok) {
        task.history.push({ at: nowIso(), event: 'gate-failed', role, state: task.state, summary: gate.summary });
        saveBoard(board);
        commitState(`loop(${task.id}): architect gate failed in round ${task.round}`);
        pushUp([INTEGRATION]);
        die(`Refused: the gate fails in your worktree (${gate.logRel}, ${gate.summary}).\nThe task stays in ${task.state}. Fix the code, not the test.\n\n${gate.out.split('\n').slice(-40).join('\n')}`);
      }
      gateNote = `PASS ${gate.summary} (${gate.logRel})`;
      task.candidate = head;
      task.state = 'REVIEW';
    }
  } else {
    const atPlan = before === 'PLAN_REVIEW';
    const review = atPlan ? readReview(task.id, task.round, '-plan', wt) : readReview(task.id, task.round, '', wt);
    if (!review || !review.verdict) {
      die(`Refused: no review with a machine-readable verdict for round ${task.round}${atPlan ? ' (plan)' : ''}.\n` +
        `Expected loop/tasks/${task.id}/reviews/R-${task.round}${atPlan ? '-plan' : ''}.md with a line "Verdict: APPROVE" or "Verdict: REJECT".`);
    }
    const objections = readObjections(task.id, wt);
    const incomplete = objections.filter((o) => !o.reason || !o.fix);
    if (incomplete.length) {
      die(`Refused: every objection needs a technical reason and a proposed fix. Incomplete:\n  ${incomplete.map((o) => `${o.file} (Reason ${o.reason ? 'ok' : 'MISSING'}, Proposed fix ${o.fix ? 'ok' : 'MISSING'})`).join('\n  ')}`);
    }
    if (!/evidence/i.test(review.text) || review.text.replace(/\s/g, '').length < 150) {
      die('Refused: the review cites no evidence. Name the tests you ran and what they showed. A verdict without evidence is an opinion.');
    }

    if (review.verdict === 'APPROVE') {
      // Main's rule of 2026-12-07 20:16 (loop/objections-register.md): no objection may be OPEN on a task
      // that is about to be approved, minor or not. The seven that slid through at DONE were all minor, and
      // the role that owns closing them acts only in PLAN_REVIEW or REVIEW, so at DONE they were unclosable
      // for good. The two ways out are a proof (RESOLVED) or a named task (CARRIED), and both are checkable
      // here: nothing is closed without evidence and nothing is left ownerless.
      const open = objections.filter((o) => o.status === 'OPEN');
      if (open.length) {
        die(`Refused: APPROVE while these objections are OPEN, minor or not:\n  ${open.map((o) => o.file).join('\n  ')}\n`
          + 'Set each one to RESOLVED with the test or commit that proves it, or to CARRIED with a line\n'
          + '"Carried by: T-0NN" naming a task on the board. A DONE task with an OPEN objection can never be\n'
          + 'closed again, because the Reviewer only acts in PLAN_REVIEW or REVIEW.');
      }
      const carried = objections.filter((o) => o.status === 'CARRIED');
      const orphaned = carried.filter((o) => !o.carriedBy || !board.tasks[o.carriedBy]);
      if (orphaned.length) {
        die(`Refused: a CARRIED objection must name a task that is on the board:\n  ${orphaned.map((o) => `${o.file} (Carried by: ${o.carriedBy || 'MISSING'})`).join('\n  ')}\n`
          + 'A carry may not point at nothing, which is what T-013\'s D-009 once did when it named RUN-003.');
      }
      const neither = objections.filter((o) => o.status !== 'RESOLVED' && o.status !== 'CARRIED');
      if (neither.length) {
        die(`Refused: an objection approved over must be RESOLVED or CARRIED. These are neither:\n  ${neither.map((o) => `${o.file} (${o.status})`).join('\n  ')}`);
      }

      // The candidate's gate summary is read after this branch, in the landing check below, so it is
      // declared in the scope that reads it. Declaring it inside the code-round branch threw a
      // ReferenceError on every code-round APPROVE - after the gate, before the merge - which is how
      // T-012's R-2 was lost: the reviewer approved and the orchestrator crashed on the way to record it.
      let candidateGateSummary = null;
      if (atPlan) {
        task.state = 'IMPLEMENTING';
        if (previousGate) task.history.push({ at: nowIso(), event: 'gate-cleared', role, round: task.round, state: task.state, dropped: previousGate });
        task.gate = null;
        gateNote = noGateThisRound;
      } else {
        const acc = readAcceptance(task.id, wt);
        if (!acc.exists || acc.total === 0) die(`Refused: loop/tasks/${task.id}/acceptance.md is missing or has no checkboxes.`);
        if (acc.unchecked.length) {
          die(`Refused: APPROVE while acceptance criteria are unchecked (${acc.checked}/${acc.total}):\n  ${acc.unchecked.join('\n  ')}\nTick only what you verified yourself.`);
        }
        // The gate must run on a tree that contains the candidate, not on one based on the integration
        // branch: a worktree without the candidate passes by absence. T-011's code round landed that way.
        const candidateInTree = !task.candidate
          || !git(['merge-base', '--is-ancestor', task.candidate, 'HEAD'], wt, { allowFail: true }).failed;
        if (!candidateInTree) {
          die(`Refused: your worktree does not contain the candidate ${String(task.candidate).slice(0, 10)}.\n`
            + 'Fetch it, rebase this turn onto it, and run the gate again. A gate on a tree without the candidate\n'
            + 'passes by absence, which is not a review.');
        }
        candidateGateSummary = task.gate ? task.gate.summary : null;
        const gate = runGate(wt, task.id, `gate-r${task.round}-reviewer`);
        reviewerGate = gate;
        task.gate = { status: gate.ok ? 'PASS' : 'FAIL', at: nowIso(), log: gate.logRel, summary: gate.summary, round: task.round, role };
        if (!gate.ok) {
          task.history.push({ at: nowIso(), event: 'gate-failed', role, state: task.state, summary: gate.summary });
          saveBoard(board);
          commitState(`loop(${task.id}): reviewer gate failed in round ${task.round}`);
          pushUp([INTEGRATION]);
keepIntegrationWrites();
          die(`Refused: the gate fails on your machine (${gate.logRel}, ${gate.summary}). APPROVE is impossible while it does.\n\n${gate.out.split('\n').slice(-40).join('\n')}`);
        }
        gateNote = `PASS ${gate.summary} (${gate.logRel})`;
      }
      verdictNote = 'APPROVE';

      const m = git(['merge', '--no-ff', '-m', `loop(${task.id}): round ${task.round} approved by reviewer\n\n${message}`, head], ROOT, { allowFail: true });
      if (m.failed) die(`Refused: the merge into ${INTEGRATION} failed:\n${m.out}\nThe candidate is intact.`);

      if (!atPlan) {
        // A-011: the gate on the integration branch is the same gate on the same content when the merge
        // produced exactly the tree the reviewer already gated - which is the usual case, because the
        // reviewer's branch carries the candidate plus its own review files and nothing else. Running it
        // twice costs about 160 seconds in a submit and that is what killed a reviewer's run after its
        // merge and before its state write. Same tree hash, same content: skip the second run, and print
        // both hashes in the log so the comparison is visible rather than claimed. Any difference in the
        // tree - one file the reviewer did not gate - and the second gate runs as it always did.
        const gatedTree = git(['rev-parse', 'HEAD^{tree}'], wt).trim();
        const mergedTree = git(['rev-parse', 'HEAD^{tree}'], ROOT).trim();
        // A-012: the whitelist decides, not a judgement about which files matter. A difference that cannot
        // be computed is passed as null, and null is never a skip.
        const diffed = git(['diff', '--name-only', gatedTree, mergedTree], ROOT, { allowFail: true });
        const differingPaths = typeof diffed === 'string' ? diffed.split('\n').map((line) => line.trim()).filter(Boolean) : null;
        const skipDecision = maySkipSecondGate({ gatedTree, mergedTree, differingPaths });
        let mainGate;
        if (skipDecision.skip) {
          const logRel = `loop/tasks/${task.id}/gate/gate-r${task.round}-main-skipped.log`;
          const logPath = path.join(ROOT, logRel);
          fs.mkdirSync(path.dirname(logPath), { recursive: true });
          fs.writeFileSync(logPath, gateSkipLog({
            gatedTree,
            mergedTree,
            differingPaths: skipDecision.paths,
            gatedSummary: reviewerGate.summary,
            gatedLog: reviewerGate.logRel,
            integration: INTEGRATION,
            candidate: head,
          }));
          mainGate = { ok: true, summary: reviewerGate.summary, logRel, skipped: true };
        } else {
          mainGate = runGate(ROOT, task.id, `gate-r${task.round}-main`);
        }
        // The merge landed the reviewer's branch. If that branch was not based on the candidate, the
        // candidate's source is not on the integration branch - and the gate here would pass on a tree
        // that never had it. The candidate's own gate count is the backstop for the same failure.
        const landedCandidate = !task.candidate
          || !git(['merge-base', '--is-ancestor', task.candidate, 'HEAD'], ROOT, { allowFail: true }).failed;
        const landingProblem = landingRefusal({
          candidate: task.candidate,
          candidateIsAncestor: landedCandidate,
          candidateGate: candidateGateSummary,
          landedGate: mainGate.summary,
        });
        if (landingProblem) {
          task.state = 'ESCALATED';
          task.escalation = { reason: 'landing-did-not-carry-the-candidate', at: nowIso() };
          writeEscalation(task, `The merge into ${INTEGRATION} did not land the candidate: ${landingProblem}.`);
          saveBoard(board);
          commitState(`loop(${task.id}): escalated - the landing did not carry the candidate`);
          pushUp([INTEGRATION]);
keepIntegrationWrites();
          die(`Refused: ${landingProblem}.\nThe task is ESCALATED; the candidate is intact on ${branch} and the operator must land it.`);
        }
        task.gate = { status: mainGate.ok ? 'PASS' : 'FAIL', at: nowIso(), log: mainGate.logRel, summary: mainGate.summary };
        if (!mainGate.ok) {
          task.state = 'ESCALATED';
          task.escalation = { reason: 'gate-failed-on-main-after-merge', at: nowIso() };
          landReviewOnly(task, head);
          writeEscalation(task, `The gate passed in both worktrees but failed on ${INTEGRATION} after the merge.`);
          saveBoard(board);
          commitState(`loop(${task.id}): escalated - gate failed on ${INTEGRATION}`);
          pushUp([INTEGRATION]);
keepIntegrationWrites();
          die(`Gate failed on ${INTEGRATION} after merge (${mainGate.logRel}). Task ESCALATED; a human must look.`);
        }
        gateNote += ` | ${INTEGRATION}: PASS ${mainGate.summary}${mainGate.skipped ? ' (same tree as the reviewer gated, not run twice)' : ''}`;
        task.state = 'DONE';
        task.mergedSha = git(['rev-parse', 'HEAD'], ROOT).trim();
      }
    } else {
      const blocking = objections.filter((o) => o.status === 'OPEN' && o.severity !== 'minor');
      if (!blocking.length) {
        die('Refused: REJECT without a blocking objection. A rejection is an objection with a reason, evidence and a fix. If the findings are minor, approve and note them.');
      }
      if (task.round >= CFG.maxRounds) {
        task.state = 'ESCALATED';
        task.escalation = { reason: 'round-cap', at: nowIso(), round: task.round };
        landReviewOnly(task, head);
        writeEscalation(task, `Round cap reached: ${task.round} of ${CFG.maxRounds} review rounds used and the Reviewer still rejects.`);
        saveBoard(board);
        appendTranscript(board, [`## Turn - reviewer - ${task.id} - round ${task.round} -> ESCALATED`, 'Round cap reached. Open objections:', ...blocking.map((o) => `- ${o.file}: ${o.reason}`), '', 'Escalated to the human. Nothing merged.']);
        commitState(`loop(${task.id}): escalated - round cap ${CFG.maxRounds}`);
        pushUp([INTEGRATION, branch]);
        clearLock();
        console.log(`ESCALATED: round cap ${CFG.maxRounds} reached. See loop/tasks/${task.id}/escalation.md`);
        return;
      }
      task.round += 1;
      task.returnTo = atPlan ? 'PLAN_REVIEW' : 'REVIEW';
      task.state = 'CHANGES_REQUESTED';
      verdictNote = 'REJECT';
      gateNote = task.gate ? `last gate: ${task.gate.status} ${task.gate.summary || ''}` : 'not run';
      landReviewOnly(task, head);
    }
  }

  saveBoard(board);
  appendTranscript(board, [
    `## Turn - ${role} - ${task.id} - ${before} -> ${task.state}`,
    `Round: ${task.round} / ${CFG.maxRounds}`,
    `Commit: ${head.slice(0, 10)}`,
    `Gate: ${gateNote}`,
    verdictNote ? `Verdict: ${verdictNote}` : null,
    `Files: ${files.map((f) => `${f.status} ${f.file}`).join(', ')}`,
    '',
    message,
  ]);
  clearLock();
  commitState(`loop(${task.id}): ${before} -> ${task.state} (${role})`);

  // A-045: the turn ends here, at this commit. Recording the tip is what lets the next submit attribute
  // the other side's commits by the orchestrator's own record instead of by the git author field.
  task.history.push({ at: nowIso(), event: 'turn-ended', role, round: task.round, state: task.state, branchHead: head });
  saveBoard(board);
  commitState(`loop(${task.id}): ${role} ended its turn at ${head.slice(0, 10)}`);

  // The other side reads the tree, not this checkout. Read the board back out of the ref that is
  // about to be pushed and refuse the turn when that tree does not carry the transition it claims.
  // T-012's plan turn wrote its state into the main checkout while the worktree's commit was the
  // only one pushed, and origin/main said PLAN with no candidate.
  const pushed = git(['show', `${INTEGRATION}:loop/state/board.json`], ROOT, { allowFail: true });
  const staleState = boardTransitionRefusal({
    board: pushed.failed ? null : pushed,
    taskId: task.id,
    expectedState: task.state,
  });
  if (staleState) {
    die(`Refused: ${staleState}\n`
      + `The turn is recorded here but ${INTEGRATION} is what the other side reads. Commit the state on `
      + `${INTEGRATION}, then submit again.`);
  }
  pushUp([INTEGRATION, branch]);
  const integrationHead = revParseOrNull(`refs/heads/${INTEGRATION}`) || '';
  console.log(`state on ${INTEGRATION}: ${integrationHead.slice(0, 10)} (push by hand this exact commit if the push above failed)`);

  console.log(`${role}: ${before} -> ${task.state} (round ${task.round}/${CFG.maxRounds})`);
  console.log(`gate: ${gateNote}`);
  if (verdictNote) console.log(`verdict: ${verdictNote}`);
  const nr = roleOwner(task.state);
  console.log(nr ? `next turn: ${nr}  ->  node loop/orchestrator.mjs turn ${nr}` : `task ${task.id} is ${task.state}`);
  endIntegrationTransaction();
}

/** Copy only the reviewer's shared artifacts onto main - never rejected code. */
/**
 * Land only the named paths from a commit onto the integration branch, without merging the branch.
 *
 * The plan stage used to merge the whole Architect branch, which put agent status and discussion
 * files on main before anyone had reviewed them, and left every later round to reconcile them.
 * A plan submit lands its artifacts (plan.md, decisions/, objections/); agent status and
 * discussion stay on the role's branch until the round resolves and the branch is merged.
 * Returns the paths actually landed.
 */
function landPaths(head, paths, message) {
  const landed = [];
  for (const p of paths) {
    if (git(['cat-file', '-e', `${head}:${p}`], ROOT, { allowFail: true }).failed) continue;
    const r = git(['checkout', head, '--', p], ROOT, { allowFail: true });
    if (r.failed) die(`Refused: could not copy ${p} from ${head.slice(0, 10)} onto ${INTEGRATION}:\n${r.out}`);
    landed.push(p);
  }
  if (!landed.length) return landed;
  if (!git(['diff', '--cached', '--name-only'], ROOT).trim()) return landed;
  git(['-c', 'user.name=orchestrator', '-c', 'user.email=orchestrator@territory-frontier.local',
    'commit', '-q', '-m', message], ROOT);
  return landed;
}

function landReviewOnly(task, reviewerHead) {
  // The reviewer's tests are runnable, so they may only join the integration branch once the code they
  // exercise is on it: a rejected round would otherwise put a test for `src/core/army.mjs` on a tree
  // that has no such file, and the gate would go red for the wrong reason.
  const candidateLanded = !task.candidate
    || !git(['merge-base', '--is-ancestor', task.candidate, 'HEAD'], ROOT, { allowFail: true }).failed;
  const { landed, refusal } = landReviewArtifacts({
    taskId: task.id,
    head: reviewerHead,
    git: (args) => git(args, ROOT, { allowFail: true }),
    readText: (rel) => readText(path.join(ROOT, rel)),
    writeText: (rel, text) => {
      const target = path.join(ROOT, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text);
    },
    candidateLanded,
  });
  if (refusal) die(`Refused: ${refusal}.\nThe review is intact on ${reviewerHead.slice(0, 10)}; nothing further was landed.`);
  // The review's tests are part of the review: without them the integration branch reads the
  // criteria as unverified and a branch rebuilt from it has lost them.
  if (landed.length) git(['add', '--', ...landed], ROOT);
  if (landed.length) console.log(`landed on ${INTEGRATION}: ${landed.join(', ')}`);
  return landed;
}

/**
 * A submit lands files on the integration branch before it finishes, so a refusal after that point used to leave them
 * there. T-027's plan round 0 is the incident: its submit wrote the plan onto loop/main and then refused, and the next
 * submit met an add/add conflict on files it had itself created.
 *
 * The submit is now a transaction. It begins when the submit starts, the refusals that deliberately record an
 * escalation keep what they wrote, and every other refusal rolls the local integration branch back to the commit the
 * submit found. Only local, unpushed commits are ever reset - nothing that reached origin is rewritten.
 */
let integrationTransaction = null;

function beginIntegrationTransaction() {
  integrationTransaction = { before: git(['rev-parse', 'HEAD'], ROOT).trim(), keep: false };
}

/** Called by the refusals that write an escalation first: what they wrote is the record and stays. */
function keepIntegrationWrites() {
  if (integrationTransaction) integrationTransaction.keep = true;
}

function endIntegrationTransaction() {
  integrationTransaction = null;
}

function rollbackIntegrationTransaction() {
  const open = integrationTransaction;
  integrationTransaction = null;
  if (!open || open.keep) return;
  const now = git(['rev-parse', 'HEAD'], ROOT).trim();
  if (now === open.before) return;
  const r = git(['reset', '--hard', open.before], ROOT, { allowFail: true });
  if (r.failed) {
    console.error(`could not roll ${INTEGRATION} back to ${open.before.slice(0, 10)}: ${r.out}`);
    return;
  }
  console.error(`rolled back: ${INTEGRATION} is back at ${open.before.slice(0, 10)}; this submit had written ${now.slice(0, 10)} before it refused.`);
}

/**
 * A-123: the state commit goes to INTEGRATION by name, not to whatever this checkout has checked out. A checkout on the
 * wrong branch used to commit loop state there, the two boards then disagreed, and three submits were refused for it.
 * `loop/lib/state-commit.mjs` builds the commit from INTEGRATION's own tree and moves the ref with a compare-and-swap,
 * so the commit is the same commit wherever the checkout is; when it is somewhere else, this says so rather than
 * leaving the next reader to discover it from a diverged board.
 */
function commitState(msg) {
  const r = commitStateTo({ root: ROOT, branch: INTEGRATION, paths: ['loop'], message: msg });
  if (r.committed && r.elsewhere) {
    console.error(`state committed to ${INTEGRATION} at ${r.commit.slice(0, 10)}; this checkout is on ${r.elsewhere}, whose index was left alone.`);
  }
  return r;
}

function writeEscalation(task, reason) {
  const open = readObjections(task.id).filter((o) => o.status === 'OPEN');
  const body = [
    `# Escalation - ${task.id}`, '',
    `At: ${nowIso()}`, `Reason: ${reason}`, `Round: ${task.round} of ${CFG.maxRounds}`, '',
    'The orchestrator does not arbitrate substance. It stops the loop and puts both positions',
    'in front of the human, who decides with:', '',
    '```', `node loop/orchestrator.mjs resolve ${task.id} --decision <STATE> --note "why"`, '```', '',
    '## Reviewer position', '',
    ...open.map((o) => `- ${o.file} [${o.severity}]\n  Reason: ${o.reason}\n  Evidence: ${o.evidence}\n  Proposed fix: ${o.fix}`),
    '', '## Architect position', '',
    `See loop/tasks/${task.id}/plan.md and the "## Architect response" sections of the objection files.`, '',
    '## The decision', '',
    'Force DONE (the human accepts the risk), send it back to CHANGES_REQUESTED with an',
    'instruction, or reset to PLAN. The note becomes part of the record.',
  ].join('\n');
  fs.mkdirSync(taskPath(ROOT, task.id), { recursive: true });
  fs.writeFileSync(taskPath(ROOT, task.id, 'escalation.md'), body + '\n');
}

function cmdResolve(taskId, opts) {
  syncFromOrigin();
  const board = loadBoard();
  const task = board.tasks[taskId];
  if (!task) die(`No such task: ${taskId}`);
  if (task.state !== 'ESCALATED') die(`Task ${taskId} is ${task.state}, not ESCALATED.`);
  const decision = String(opts.decision || '').toUpperCase();
  const allowed = ['DONE', 'CHANGES_REQUESTED', 'PLAN', 'IMPLEMENTING', 'PLAN_REVIEW', 'REVIEW'];
  if (!allowed.includes(decision)) die(`--decision must be one of: ${allowed.join(', ')}`);
  if (!opts.note || opts.note === true) die('--note is required: the human reason is part of the record.');
  const before = task.state;
  task.state = decision;
  task.history.push({ at: nowIso(), event: 'human-resolve', decision, note: opts.note });
  fs.appendFileSync(taskPath(ROOT, taskId, 'escalation.md'), `\n## Human decision (${nowIso()})\n${decision}: ${opts.note}\n`);
  saveBoard(board);
  commitState(`loop(${taskId}): human resolved ${before} -> ${decision}`);
  pushUp([INTEGRATION]);
  console.log(`${taskId}: ${before} -> ${decision}. Next turn: ${roleOwner(decision) || 'nobody'}.`);
}

function cmdGate(role) {
  const board = loadBoard();
  const task = activeTask(board);
  // No role: the manual gate on the integration branch, which re-checks the tree a reader is looking at. It
  // writes a timestamped log of its own and is not the log a submit looks for.
  if (!role) {
    const g = runGate(ROOT, task.id, `gate-manual-${nowIso().replace(/[:.]/g, '-')}`);
    task.gate = { status: g.ok ? 'PASS' : 'FAIL', at: nowIso(), log: g.logRel, summary: g.summary, round: task.round, role: 'manual' };
    saveBoard(board);
    commitState(`loop(${task.id}): manual gate ${g.ok ? 'PASS' : 'FAIL'}`);
    console.log(`${g.ok ? 'PASS' : 'FAIL'} ${g.summary} -> ${g.logRel}${g.reused ? ' (reused: the same tree already gated)' : ''}`);
    if (!g.ok) { console.log(g.out.split('\n').slice(-40).join('\n')); process.exitCode = 1; }
    return;
  }
  // With a role: the gate that role's round is judged on, run on that role's own worktree under the same label
  // `submit` will look for, so the heavy run happens once and in a command of its own (see `runGate`'s reuse).
  const who = role;
  const cfg = CFG.roles[who];
  if (!cfg) die(`No such role: ${who}. One of: ${Object.keys(CFG.roles).join(', ')}.`);
  const wt = path.join(ROOT, cfg.worktree);
  if (!fs.existsSync(wt)) die(`Worktree ${cfg.worktree} is missing. Run: node loop/orchestrator.mjs init`);
  const g = runGate(wt, task.id, `gate-r${task.round}-${who}`);
  task.gate = { status: g.ok ? 'PASS' : 'FAIL', at: nowIso(), log: g.logRel, summary: g.summary, round: task.round, role: who };
  saveBoard(board);
  commitState(`loop(${task.id}): manual gate ${g.ok ? 'PASS' : 'FAIL'} on ${cfg.branch}`);
  console.log(`${g.ok ? 'PASS' : 'FAIL'} ${g.summary} -> ${g.logRel}${g.reused ? ' (reused: the same tree already gated)' : ''}`);
  if (!g.ok) { console.log(g.out.split('\n').slice(-40).join('\n')); process.exitCode = 1; }
}

/** Read one gate log and say what it is. Read-only, and the check the truncation fix is proved with. */
function cmdGateRead(file) {
  if (!file || file === true) die('Usage: node loop/orchestrator.mjs gate-read <path-to-a-gate-log>');
  const target = path.isAbsolute(file) ? file : path.join(ROOT, file);
  if (!fs.existsSync(target)) die(`No such gate log: ${target}`);
  const text = fs.readFileSync(target, 'utf8');
  const read = gateOutcome(text);
  const tree = /^tree: (\S+) on (.*)$/m.exec(text);
  console.log(`${read.status.toUpperCase()}  ${read.summary}`);
  console.log(`tree: ${tree ? `${tree[1]} on ${tree[2]}` : '(no tree line)'}`);
  if (read.status === 'incomplete') console.log('This run did not finish. It is not a failing test, and nothing may be recorded from it.');
}

function cmdVerify(taskId) {
  const board = loadBoard();
  const task = board.tasks[taskId] || activeTask(board);
  const problems = [];
  if (task.state !== 'DONE') problems.push(`state is ${task.state}, not DONE`);
  const acc = readAcceptance(task.id);
  if (!acc.exists || acc.unchecked.length) problems.push(`acceptance ${acc.checked}/${acc.total} checked`);
  // Main's rule of 2026-12-07 20:16: a DONE task with an OPEN objection fails here instead of passing
  // quietly, and a CARRIED objection is reported as work belonging to the task that carries it.
  const all = readObjections(task.id);
  const open = all.filter((o) => o.status === 'OPEN');
  if (open.length) problems.push(`open objections on a DONE task: ${open.map((o) => o.file).join(', ')}`);
  const carried = all.filter((o) => o.status === 'CARRIED');
  const orphaned = carried.filter((o) => !o.carriedBy || !board.tasks[o.carriedBy]);
  if (orphaned.length) problems.push(`carried to a task that is not on the board: ${orphaned.map((o) => `${o.file} -> ${o.carriedBy || 'MISSING'}`).join(', ')}`);
  if (!task.gate || task.gate.status !== 'PASS') problems.push('no passing gate recorded');
  const review = readReview(task.id, task.round);
  if (!review || review.verdict !== 'APPROVE') problems.push('last review is not APPROVE');
  if (problems.length) {
    console.log(`NOT DONE - ${task.id}`);
    for (const p of problems) console.log(`  - ${p}`);
    process.exitCode = 1;
    return;
  }
  console.log(`DONE - ${task.id}: gate ${task.gate.summary}; review APPROVE; ${acc.checked}/${acc.total} criteria; merged ${String(task.mergedSha || '').slice(0, 10)}`);
  for (const o of carried) console.log(`  carried: ${o.file} -> ${o.carriedBy} (that task's work, not this one's)`);
}

/* -------------------------------------------------------------------- main */

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { opts[a.slice(2)] = next; i += 1; } else opts[a.slice(2)] = true;
    } else opts._.push(a);
  }
  return opts;
}

const [, , cmd, ...rest] = process.argv;
const opts = parseArgs(rest);
const arg0 = opts._[0];

try {
  switch (cmd) {
    case 'init': cmdInit(); break;
    case 'status': cmdStatus(); break;
    case 'next': cmdNext(); break;
    case 'packet': cmdPacket(arg0); break;
    case 'turn': cmdTurn(arg0, typeof opts.task === 'string' ? opts.task : null); break;
    case 'submit': cmdSubmit(arg0, opts); break;
    case 'revise': cmdRevise(arg0, opts); break;
    case 'release': cmdRelease(arg0); break;
    case 'gate': cmdGate(arg0); break;
    case 'gate-read': cmdGateRead(arg0); break;
    case 'verify': cmdVerify(arg0); break;
    case 'resolve': cmdResolve(arg0, opts); break;
    default:
      console.log(`orchestrator - deterministic turn scheduler for the two-agent loop

  init                        create the two worktrees and their branches
  status                      board, lock, open objections, acceptance progress
  next                        who is due next (for a scheduler)
  packet <role>               the handoff packet for a separate agent: facts, no reasoning
  turn <role> [--task <id>]   take the lock, sync the worktree, print the brief (a role's own live task by default)
  submit <role> [--task <id>] --message   validate the turn, run the gate, advance the state
  revise <role> [--task <id>] --message   replace a candidate that is still in review, before the reviewer's turn
  release <role>              give the turn back without submitting
  gate                        run the test gate on the integration branch
  verify [task]               check a task's completion conditions
  resolve <task> --decision <state> --note <why>   a human settles an escalation

  roles: ${ROLE_NAMES.join(', ')}`);
  }
} catch (err) {
  // A submit that refuses leaves nothing landed (see beginIntegrationTransaction).
  rollbackIntegrationTransaction();
  if (err instanceof Refusal) { console.error(`\n${err.message}\n`); process.exitCode = 2; }
  else throw err;
}
