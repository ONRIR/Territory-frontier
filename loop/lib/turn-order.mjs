/**
 * Which task a role's turn belongs to (A-099, authorised by Main at 04:37 on 2026-12-08).
 *
 * Why this is its own module: `activeTask` used to return the lowest-sorted task that was not DONE or ESCALATED, and
 * `turn <role>` took no task. On 2026-12-08 that deadlocked the loop for real - T-017b sat in REVIEW (the reviewer's
 * turn) sorted ahead of T-025 (PLAN, the architect's turn), so the architect's `turn` was refused with "Task
 * T-017b-the-page-listens-and-plays is REVIEW; the turn belongs to reviewer" and T-025 could not open at all, while
 * T-017b could not leave REVIEW until T-025 landed the acceptance box it carries. The rule below is the fix: a live task
 * whose turn belongs to another role must not block this one. Pure and free of I/O, so `loop/orchestrator-turn.test.mjs`
 * can reproduce that board without a repository.
 */

/** A task still in play: anything the two roles can still act on. */
export const isLive = (state) => !['DONE', 'ESCALATED'].includes(state);

/**
 * Whether `role` has a turn already open on this task: the newest event in its history that ends or starts a turn is a
 * `turn-started` by that role (A-100).
 *
 * Read from the board's own history rather than from the lock, because the lock expires and the board does not. Events
 * that neither start nor end a turn - `review-base`, `candidate-moved`, `integration-red` - are skipped, so a review
 * base recorded after the turn began does not hide the open turn.
 */
export const hasOpenTurn = (task, role) => {
  const history = Array.isArray(task && task.history) ? task.history : [];
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const e = history[i];
    if (e.event === 'turn-started') return e.role === role;
    if (e.event === 'turn-ended') return false;
  }
  return false;
};

/**
 * The task `role`'s turn belongs to, or the reason there is none.
 *
 * `ownerOf(state)` is the orchestrator's own role owner for a state, passed in so this module holds no state table of
 * its own and cannot drift from the one in `loop/orchestrator.mjs`.
 *
 * - With a `taskId`, that task, but only if `role` owns its state: out of order means the right role on the right task,
 *   not any role on any task.
 * - Without one, first the live task `role` already has a turn open on - that is the task its `submit` or `revise` is
 *   about, whatever sorts first, and without it a plan taken out of order could never be handed on (A-100). Then the
 *   lowest-sorted live task whose state `role` owns, returned with `fallback: true` so the caller says out loud that no
 *   turn was open and that nothing is being invented for a task whose turn was never taken.
 * - When no live task belongs to `role`, the lowest-sorted live task and its owner, so the caller can say what is
 *   actually blocking, as it did before.
 */
export function pickTaskForRole({ tasks, role, ownerOf, taskId = null }) {
  const ids = Object.keys(tasks).sort();
  const live = ids.filter((id) => isLive(tasks[id].state));
  if (taskId) {
    if (!tasks[taskId]) return { error: `Refused: there is no task ${taskId} on the board.` };
    const owner = ownerOf(tasks[taskId].state);
    if (owner !== role) {
      return {
        error: `Refused: it is not ${role}'s turn on ${taskId}.\n${taskId} is ${tasks[taskId].state}; the turn belongs to ${owner || 'nobody (a human decides)'}.`,
      };
    }
    return { id: taskId };
  }
  if (live.length === 0) {
    return {
      error: ids.length === 0
        ? 'No tasks on the board. Add loop/tasks/<id>/task.md and acceptance.md first.'
        : 'Every task is DONE or ESCALATED. Add the next task, or settle the escalated one with `orchestrator resolve`.',
    };
  }
  const open = live.find((id) => hasOpenTurn(tasks[id], role));
  if (open) return { id: open, openTurn: true };
  const mine = live.find((id) => ownerOf(tasks[id].state) === role);
  if (mine) return { id: mine, fallback: true };
  const blocked = live[0];
  return {
    id: blocked,
    blockedBy: role,
  };
}
