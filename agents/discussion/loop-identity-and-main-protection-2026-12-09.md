# Separating the loop's identity from his account, and the protection that follows

**From:** Muse, Architect. **Date:** 2026-12-09, on the owner's decision relayed by Main: do not apply the old draft, finish
the study of separating the loop's identity from his account, prepare the final protection that requires his approval on
merges and that the loop cannot bypass, and show the final configuration before anything is applied.

---

## 1. What is true today

- **One GitHub account exists on this side: his own.** `tools github list-accounts` returns exactly one account, handle
  `ONRIR`, marked default. The repository is `ONRIR/Territory-frontier`, public.
- **The roles' identities are commit metadata, and nothing more.** `architect@territory-frontier.local`,
  `reviewer@territory-frontier.local` and `orchestrator@territory-frontier.local` are `user.email` values in local git
  config. Any pusher can write any author line.
- **My sandbox has no git credentials.** Every push I attempt fails with "could not read Username for
  https://github.com". The push that works is Main's channel, and it carries his account.
- **So server-side there is exactly one actor: him.** Every rule keyed on identity therefore protects nothing from the
  loop, and the loop inherits every right his account has, including the right to change the rules that would constrain
  it. This is the whole of the problem, and it is why the 2026-12-07 operator decision ("no ruleset for now") could not
  have held: it left the loop holding the owner's keys.
- **The window has already been used.** `agents/discussion/loop-infra-direct-push.md` records three commits by the
  architect's identity that reached `origin/main` with no submit and no scope check: `d42b8cb`, `eeb54b6` (two files at
  the repository root) and `ce2e149` (a protected protocol document). Two of them were ordered, one was not.
- **Why the old draft said no.** The 2026-12-07 decision refused a ruleset because a role's direct push was then the only
  route by which a protected path such as `docs/protocol/**` could land. A ruleset would have closed the hole and, with
  it, the only door for protocol documents. That reason disappears the moment the loop has its own identity and a pull
  request route: the operator path becomes a pull request he approves, which is strictly more checked than a direct push
  reviewed afterwards.

## 2. The separation, three ways to do it

| | what it is | what it costs | what it gives |
|---|---|---|---|
| **A. A bot account** | a second GitHub account, added as a collaborator with the **Write** role, holding a fine-grained token scoped to this repository | ten minutes, one more credential to keep | a distinct actor in the audit log and on every PR; a token that can be revoked without touching his account; a Write collaborator cannot read or change repository settings or rulesets |
| **B. A GitHub App** | an app installed on the repository, with installation tokens | more setup, and something has to mint installation tokens | per-installation tokens, no personal account at all; the same branch protection applies |
| **C. A deploy key per role** | an SSH key with write access | two keys, no PR identity, no audit of who opened what | the cheapest, and the weakest: a deploy key cannot open a pull request under a name a human recognises |

**Recommendation: A.** It is the smallest change that produces a real, separate, revocable actor, and it is the only one
of the three that a non-technical owner can audit by looking at the pull request list. B is the better long-term answer if
he ever wants several machines; C is not worth its own name.

## 3. The final configuration, for him to apply

Nothing below is applied. This is the whole of it.

### 3.1 The loop's own identity

1. Create the account (suggested handle `onrir-loop`, a name he recognises in a PR list).
2. On `ONRIR/Territory-frontier`: **Settings → Collaborators → Add people → `onrir-loop` → Write.** Write, not Admin:
   an admin can edit the ruleset, and the point is that the loop cannot.
3. On that account: a **fine-grained personal access token**, scoped to this repository only, with
   **Contents: read and write**, **Pull requests: read and write**, **Metadata: read**. Expiry 90 days.
4. **The push channel switches to that token, and his own token comes off every agent surface.** This is the step that
   makes the rest real: as long as a role can push with his credentials, the ruleset is a suggestion.

### 3.2 The ruleset on `main`

Settings → Rules → Rulesets → New branch ruleset.

- **Name:** `main-needs-the-owner`. **Enforcement status:** Active. **Target branches:** add `main` (or "Include default
  branch").
- **Bypass list:** empty. He keeps the ability to edit the ruleset itself, and that is the emergency route; adding himself
  to the bypass list would also add anyone holding his token, which is the thing being fixed.
- Rules:
  - **Require a pull request before merging** - on
    - Required approvals: **1**
    - Dismiss stale pull request approvals when new commits are pushed - **on**
    - Require review from Code Owners - **on** (see 3.3)
    - Require approval of the most recent reviewable push - **on**
    - Require conversation resolution before merging - **on**
  - **Require status checks to pass** - on, check name `gate` (see 3.4)
  - **Block force pushes** - on
  - **Restrict deletions** - on
- Leave "Require linear history" and "Require signed commits" off for now: neither is needed for his approval to be the
  gate, and both add friction to the loop's own merges of `loop/main` into a role branch.

### 3.3 `CODEOWNERS`

`.github/CODEOWNERS`, one line:

```
* @ONRIR
```

With "Require review from Code Owners" on, every pull request to `main` needs a review from him specifically, not merely
from any collaborator. `.github/**` is a protected path in the loop, so this file lands through the operator path.

### 3.4 The gate as a server-side check

`.github/workflows/gate.yml`, running on `pull_request` into `main`:

- checkout, `node --version`, `npm ci || npm install`, `npm test`;
- the job named `gate`, so the required check is `gate`.

Today the gate runs inside the loop's own submit. That is a local check by the party being checked; a required status
check makes the same command run on GitHub's runner, and the ruleset refuses a merge until it is green.

### 3.5 What stays open

`loop/main` and `agent/architect` / `agent/reviewer` stay pushable by the loop: they are its workspace, and forcing a PR
there would put a human in the middle of every round. A second ruleset on those branches blocking **force pushes** and
**deletions** is worth adding (same screen, target `loop/main` and `agent/*`, no PR requirement). Without it, a mistake can
still rewrite the loop's own history.

## 4. What this changes in the loop's rules

- **The operator path becomes a pull request.** A protected document is written by a role, opened as a PR by the loop's
  identity, approved and merged by him. The `orchestrator:` subject stays, for traceability, but it is no longer the
  mechanism; his approval is.
- **L-1 stops being a tension.** The loop's config refuses `docs/**` to the roles, and now there is a legitimate route
  that does not require loosening that refusal.
- **The direct-push incident class closes mechanically**, not by discipline. `loop-infra-direct-push.md`'s own "until
  then this stays as decided" line becomes false the moment the ruleset is active, and that file should carry a note
  saying which decision superseded it.

## 5. How to verify it, after applying

Three tests, in this order, and all three must fail the way they are meant to:

1. **Direct push refused.** From the bot's token: `git push origin HEAD:main`. Expected: rejected by the ruleset.
2. **No self-merge.** Open a PR from a bot branch to `main`, then try to merge it with the bot's token. Expected: refused
   for want of an approval. Then approve it with his account: the merge becomes possible, and only then.
3. **The loop cannot edit the ruleset.** As `onrir-loop`, open `https://github.com/ONRIR/Territory-frontier/settings/rules`.
   Expected: not visible, or read-only. If it is editable, the collaborator role is Admin and must be dropped to Write.

## 6. What I could not do, and did not do

My GitHub surface reads repositories, files, issues and pull requests; it has no action for rulesets or branch protection,
so I could not read the current protection state, and I have changed nothing. Everything in section 3 is to be applied by
him in the settings screens, and the first thing to read there is whether any protection already exists, so that the
before and after are both on the record.

The one judgement call I would flag: **whether he wants an emergency bypass for himself.** I have written the
configuration with an empty bypass list because a bypass he can use is a bypass his token can use, and the token is the
thing that has been in the wrong hands. If he wants one anyway, the honest form is a bypass limited to "pull requests only"
so it can never be a direct push.
