# SOP: Integrating Replit into the Existing Project Workflow

**Updated based on observed real-world behavior** (confirmed via actual project folder trees, before/after):
- Replit Agent does **not** wait for you to point it at a dedicated branch — it automatically creates its own branch, named `{replit-username}-replit` (e.g. `nevil-kristi-replit`), alongside `main`. Treat this auto-created branch as the official client/Replit-side branch — no manual setup needed for that part.
- Replit Agent can restructure a single-app project into a **pnpm monorepo**, scaffolding entirely new packages (a backend API server, a component sandbox, API-client/schema generators, a DB layer) that did not exist before, not just editing your existing app.
- Replit automatically creates a `.migration-backup/` folder containing a full copy of the pre-restructure project — a useful safety net, but not a substitute for your own git tags.

**Goals this SOP covers:**
1. A clear, safe way to pull the client's Replit-side changes into your developer branch, separating genuine content/code edits from Agent-scaffolded architecture — then get developer/merged work back to the client's Replit.
2. A reliable way to revert if a client-side change breaks something.
3. A checkpoint for developers/DevOps to verify the build and deployment path (e.g. to Vercel) still works after pulling in Replit's changes, since Replit's build setup may differ from what your deployment pipeline expects.

---

## 0. One-Time Setup

1. **Confirm the branch Replit created.** Check `git branch -a` — look for `{username}-replit`. Don't create a separate `client-replit` branch; adopt this one as the buffer branch to avoid divergence between what Replit thinks it's syncing and what you're merging from.

2. **Branch map**

   | Branch | Purpose | Who edits it |
   |---|---|---|
   | `{username}-replit` (Replit-created) | Mirrors the client's Replit workspace, including any Agent-scaffolded packages | Client (via Replit) |
   | `developer` | Where your team reviews, filters, and integrates changes from the Replit branch | Developers |
   | `main` | Stable, production-ready code, deployed to Vercel via GitHub integration | Nobody directly — only via reviewed merges |

3. **Tag `main` at every stable point** (see Section 5) so rollback is always one command away.

4. **Set expectations with the client/Agent up front:** Replit Agent may scaffold new services or restructure the project unprompted. Agree on which categories of change (new backend services, DB layers, new dependencies) require developer sign-off before merging, versus which are safe to accept automatically (content/copy/UI tweaks within the existing app).

---

## 1. What Changes in the Folder Structure After Connecting Replit

**Correction based on observed behavior:** Replit's Agent does more than add config files on top of your project — it can actively restructure parts of it. Comparing an original checkout to the same project after being opened/imported into Replit showed:

| | Before Replit | After Replit |
|---|---|---|
| Package manager | npm (`package-lock.json`) | **pnpm** (`pnpm-lock.yaml`, `pnpm-workspace.yaml`) |
| `.eslintrc.json` | present | gone |
| `.env.sample` | present | gone |
| `README.md` | present | gone |
| `lib/`, `scripts/` | present | not visible in the same location |
| Replit-specific additions | none | `.replit`, `.replitignore`, `.agents/`, `replit.md`, `.replit-artifact/`, `.migration-backup/` |

**New files Replit adds:**

| File/folder | Purpose |
|---|---|
| `.replit` | Run/deploy config — the command that starts the app |
| `.replitignore` | Replit's own ignore rules, separate from `.gitignore` |
| `.agents/` | Replit Agent metadata |
| `replit.md` | Agent-generated project notes/documentation |
| `.replit-artifact/` | Agent-generated build/artifact output, nested inside the app folder |
| `.migration-backup/` | Backup Replit creates automatically when it restructures the project — **check this folder first if files appear to have gone missing**, since it's often where the pre-migration versions land |

**New packages Replit Agent may scaffold that didn't exist before** (confirmed from an actual before/after comparison):

| New package/folder | What it is | Review needed? |
|---|---|---|
| `artifacts/{app-name}` | Your original app, moved into the monorepo — may mix framework files (e.g. both Next.js `app/` and Vite's `index.html`/`vite.config.ts`) | **Yes** — confirm which build actually runs the app |
| `artifacts/api-server` | A scaffolded backend API service | **Yes** — was this asked for, or Agent-generated? |
| `artifacts/mockup-sandbox` | A Vite + shadcn/ui component sandbox | Usually safe to exclude from `developer`/`main` unless actively used |
| `lib/api-client-react`, `lib/api-spec`, `lib/api-zod` | Auto-generated API client/schema tooling | **Yes** — only relevant if `api-server` is being kept |
| `lib/db` | A Drizzle ORM database package | **Yes** — implies a DB dependency your production app may not have |
| `scripts/` (with `post-merge.sh`) | Agent-added git hooks | **Yes** — review before letting it run automatically on merge |
| `attached_assets/` | Files uploaded during Agent chat sessions | Usually safe to exclude — rarely part of the actual app |

**What this means for the SOP:** treat every pull from the Replit branch as requiring a **triage step** — separate "the client edited page copy / a component" from "Agent scaffolded a new service" before merging anything into `developer`. See Section 3.

---

## 2. Preventing Structural Drift: Agent Customization & Auto-Tagging

Two Replit-native tools reduce how often Sections 1 and 3–4 even need to be used — one keeps Agent from restructuring the project unprompted, the other automates tagging so a stable checkpoint is never missed.

### 2.1 Teaching Replit Agent to respect the folder structure

Replit has two mechanisms for this, and they solve slightly different problems:

**Workspace-wide Custom Instructions** (Pro/Enterprise plans — greyed out on free/Starter):
- Location: profile/workspace menu → **Workspace Settings → Customization → Custom Instructions**.
- Always-on, injected into every Agent session in every project in the workspace, before any prompt is typed.
- Best for short, always-true rules, e.g.:
  ```
  Do not restructure this project into a monorepo. Do not create new
  top-level folders (artifacts/, lib/, scripts/) without explicit
  confirmation first. Keep the package manager as npm — do not switch
  to pnpm or yarn.
  ```
- If this field is not selectable/greyed out, it's almost always a plan limitation — check plan under account → Usage/Billing. Use the `AGENTS.md` approach below instead if you're on a free plan.

**`AGENTS.md` file** (works on every plan, project-specific):
- Create a new file named `AGENTS.md` in the project root (same level as `package.json`).
- Agent reads it automatically as project context every session — no settings menu required.
- Best for documenting the actual folder map, since it's more detailed than a short instruction:
  ```markdown
  # Project Conventions

  - Do NOT restructure this project into a monorepo.
  - Do NOT create new top-level folders (artifacts/, lib/, scripts/)
    without explicit confirmation first.
  - Keep the package manager as npm — do not switch to pnpm or yarn.
  - App structure stays as: src/app, src/components, src/config, src/lib.
  ```

**Recommended for this project:** use both if on Pro/Enterprise (short rule in Custom Instructions, detailed map in `AGENTS.md`); use `AGENTS.md` alone if on a free plan. Neither is a hard technical lock — Agent is guided to follow them but isn't guaranteed to — so Section 3's triage step during pulls remains necessary regardless.

### 2.2 Auto-creating a git tag via a Replit Workflow

Replit's **Workflows** feature can run a chained shell command on demand, which removes the risk of a tag being created locally but never pushed (the root cause of the `git tag`/`git ush` issue seen earlier).

**Setup:**
1. Open the **Workflows** pane (Tools sidebar, or Cmd/Ctrl+K → search "Workflows").
2. **+ New Workflow** → name it `Tag Stable Checkpoint`.
3. Set execution mode to **Sequential**.
4. Add an **Execute Shell Command** task:
   ```bash
   git add -A && git commit -m "checkpoint" --allow-empty && git tag "stable-$(date +%Y%m%d-%H%M%S)-replit" && git push origin --tags
   ```
5. Save. This appears as a one-click button in the Workflows pane.

**Caution:** don't bind this to the Run button if the project runs frequently during active editing — that would flood the repo with tags. Keep it a manual, one-click workflow triggered at actual handoff points (before/after a merge, before handing back to the client), matching the tagging discipline already established in Section 5.

---

## 3. Client → Developer Branch (pulling in client's Replit changes)

1. Client makes changes in Replit; Replit Agent auto-commits/pushes to the `{username}-replit` branch.
2. Developer fetches and reviews **before merging** — this is a triage step, not a blind merge:
   ```bash
   git fetch origin
   git checkout developer
   git diff developer origin/{username}-replit --stat
   ```
   Scan the file list for anything under `artifacts/api-server`, `lib/db`, or other Agent-scaffolded packages (see Section 1 table). Flag anything unexpected for a quick conversation with the client/team before proceeding — don't assume every file in the diff was an intentional request.
3. Once triaged, merge:
   ```bash
   git merge origin/{username}-replit
   ```
   Resolve conflicts locally, then push:
   ```bash
   git push origin developer
   ```
4. **Build & deploy verification (developer + DevOps) — do this before merging into `main`:**
   - **Confirm the build command still matches production.** Replit's `.replit` file defines its own run command, which may not be what Vercel expects. Check `package.json` scripts (`build`, `start`) directly — don't assume they're unchanged after an Agent restructure.
   - **Check `vercel.json` / Vercel project settings** for the correct root directory. If the app moved to `artifacts/{app-name}/` in a monorepo layout, Vercel's "Root Directory" setting needs to point there, not to the repo root — this is the most common break after a Replit monorepo conversion.
   - **Run the production build locally** before pushing further:
     ```bash
     pnpm install
     pnpm --filter {app-name} build
     ```
     (or `npm run build` inside the app folder, if you've kept npm) — confirm it completes without errors and matches what Vercel would run.
   - **Check for framework drift.** If Replit added Vite-specific files (`vite.config.ts`, `index.html`) alongside existing Next.js files, decide which framework is authoritative before deploying — running both is not a valid production state.
   - **Verify environment variables.** New packages (e.g. `lib/db`) may require env vars that exist in Replit's Secrets but aren't yet set in Vercel's project settings. Cross-check both.
   - **Do a preview deploy first.** Push to a branch connected to a Vercel preview environment (not production) and confirm the preview builds and runs correctly before merging to `main`.
5. Once verified, `developer` gets merged into `main` through your normal PR/review process, which triggers the real Vercel production deploy.

**Checkpoint:** at this point, `developer` (and eventually `main`) reflects only the reviewed, intentional client changes — not unreviewed Agent scaffolding — and has been confirmed to build and deploy correctly on Vercel.

---

## 4. Developer → Back to Client's Replit

Once the developer's changes (or the merged result) are ready to hand back to the client so they can keep working in Replit on top of it:

1. Merge the finished work into `{username}-replit`:
   ```bash
   git checkout {username}-replit
   git merge developer          # or main, if that's the source of truth you want to hand back
   git push origin {username}-replit
   ```
2. In the client's Replit workspace, they **Pull** from Git (`Tools → Git → Pull`) to bring those changes into their live environment.
3. Notify the client (Slack/email/ticket) that new code has landed and a pull is needed — Replit doesn't auto-pull for them.

**Note:** decide up front whether the client should ever pull directly from `main`. Routing through `{username}-replit` gives you a buffer to control exactly what the client receives and when.

---

## 5. Rollback / Revert (if something breaks on the client side)

**Preventive step (do this always):** tag every stable state before handing code to the client.
```bash
git tag -a stable-YYYY-MM-DD -m "Stable checkpoint before client handoff"
git push origin stable-YYYY-MM-DD
```

**If the client's Replit changes break something:**

- **Option A — revert just the client's branch:**
  ```bash
  git checkout {username}-replit
  git reset --hard stable-YYYY-MM-DD
  git push origin {username}-replit --force
  ```
  Client then pulls in Replit to get the rolled-back state.

- **Option B — revert a specific bad commit without losing later good work:**
  ```bash
  git revert <bad-commit-hash>
  git push origin {username}-replit
  ```
  Safer than a hard reset if other valid changes happened after the bad one.

- **Option C — Replit's own Checkpoints/History** (if enabled) can restore the workspace to a prior state directly inside Replit, independent of Git — useful as a fast, no-terminal fallback for the client or a non-technical team member.

### 5.1 Step-by-Step: Performing the Revert (Dev via CLI, PM via GUI)

Since both developers and the PM have force-push rights on `{username}-replit`, here's exactly how each role should execute a revert, so there's no ambiguity about who does what or which tool to use.

**For Developers (command line / terminal):**
1. Open a terminal in the local repo and make sure you're up to date: `git fetch origin`.
2. Confirm which tag you're reverting to — list recent tags with `git tag -l "stable-*" --sort=-creatordate` and pick the most recent one *before* the breaking change.
3. Check out the branch being reverted: `git checkout {username}-replit`.
4. Run the reset: `git reset --hard stable-YYYY-MM-DD` (substitute the actual tag name from step 2).
5. Push the rewritten history: `git push origin {username}-replit --force`. Note this requires the force-push permission granted in branch protection (Section 5, Permissions).
6. Confirm with the client that they need to Pull (not Push) in their Replit workspace to receive the reverted state — otherwise their local Replit copy will conflict on their next commit.
7. Run through the Package Manager Check below immediately after, since a hard reset alone won't fix a pnpm/npm mismatch.

**For the PM (using the Git GUI — VS Code's Source Control panel or GitLens, no terminal commands needed):**
1. Open the project in VS Code and switch to the `{username}-replit` branch using the branch name shown in the bottom-left status bar — click it and select the branch from the list.
2. Open the **GitLens** panel (sidebar icon) and look at the commit history/timeline for the branch. Find the commit that matches the last known-good tag (tags appear labeled in the GitLens graph, e.g. `stable-2026-07-01`).
3. Right-click that commit in the GitLens history view and choose **Reset Current Branch to Commit** (labeled "Reset ... to This Commit" depending on GitLens version). Select **Hard Reset** when prompted — this discards changes after that point, matching what `git reset --hard` does on the CLI.
4. Go to the **Source Control** panel (the branch icon in the left sidebar), and use the **"..."** menu → **Push (Force)** to push the reset branch. VS Code will show a warning since this rewrites history — confirm it.
5. Message the client that a revert has been pushed and they need to Pull inside Replit (`Tools → Git → Pull`) before making further edits.
6. Flag the developer team immediately after any PM-initiated revert so they can run the Package Manager Check (below) — the GUI reset doesn't handle lockfile/package-manager mismatches automatically, same as the CLI path.

**Either path — do not skip:** always create the reset with the intention of restoring to a *tagged* commit, never an arbitrary recent commit picked by eye. Tags exist specifically so both the CLI and GUI paths point at the same, agreed-upon "last known good" state (see the preventive tagging step at the top of Section 5).

**Package manager check (don't skip this):** if Replit converted the project to pnpm (see Section 1), a plain code revert isn't enough to fully restore the original state. Also check for and, if needed, revert:
- Delete `pnpm-lock.yaml` / `pnpm-workspace.yaml` if the original project used npm.
- Restore `package-lock.json` from the tagged stable commit.
- Run a clean `npm install` after reverting to rebuild `node_modules` against the restored lockfile — don't assume the existing `node_modules` is still valid once the lockfile changes.
- Check `.migration-backup/` (if present) for any files that went missing during the Replit migration before assuming they need to be recreated from scratch.

**Communication step:** always confirm with the client before force-pushing or resetting their branch — since it rewrites history, anything they haven't pushed yet will be lost.

**Permissions:** only developers and the PM should have force-push rights on `{username}-replit`. Enforce this with a GitHub branch protection rule restricting force-pushes to that specific branch to the dev/PM team, rather than leaving it to informal agreement — this also prevents the Replit-side Git connection itself from ever force-pushing over history.

---

## 6. Alternate Flow: Client Pushes Directly to Production (`main`)

Use this section if the client's Replit is connected straight to `main` with no `{username}-replit` buffer branch. There's no branch to catch a bad change before it goes live, so the safety net has to be automated instead of manual.

### 6.1 Auto-snapshot before every deploy

Set up a CI hook (GitHub Action) that fires on every push to `main` and tags the *previous* commit — the last known-good state — before the new change is live:

```yaml
on:
  push:
    branches: [main]
jobs:
  tag-before-deploy:
    steps:
      - run: git tag "pre-deploy-$(date +%Y%m%d-%H%M%S)" $(git rev-parse HEAD~1)
      - run: git push origin --tags
```

No one has to remember to do this — it happens on every push automatically.

### 6.2 Gate the deploy with a fast CI check

Add a required check (tests/lint/smoke test) that runs on push:
- If feasible, use branch protection so a failing check **blocks the push from landing** on `main` at all.
- If not feasible (client needs to push freely), let the check block the *deploy* step instead, while the commit still lands on `main`.

This catches obvious breaks before they're user-facing without adding a manual approval step that slows the client down.

### 6.3 One-command / one-click rollback

- **If deploying via Replit Deployments:** use Replit's built-in deployment history — rollback is a click to redeploy the previous version, no git required. Fastest option if your production target is Replit itself.
- **If deploying elsewhere (Vercel, Heroku, own infra) off `main`:**
  ```bash
  git checkout main
  git reset --hard pre-deploy-20260701-143000   # last auto-tag
  git push origin main --force
  ```
  Trigger a redeploy from that commit. Keep this exact command documented and rehearsed so anyone on the team can run it under pressure.

### 6.4 Don't forget state, not just code

If the client's change includes a database migration or config change, a code rollback alone won't fix it:
- Take a DB backup/snapshot in the same automation step as the code tag, so they're always paired.
- Write migrations to be reversible (`down` migrations) wherever possible.

### 6.5 Fast feedback loop

Add a lightweight post-deploy health check (uptime ping, error-rate monitor) that alerts the team within minutes of a bad deploy. Direct-to-prod only works if you find out fast — reverting fast doesn't help if you don't notice for a day.

### 6.6 Recommendation

If production stability matters, consider a **near-instant buffer** instead of true direct-to-`main`: the client still connects to `main`, but the actual deploy only fires automatically after CI passes (seconds, not a review queue). This gives most of the rollback safety of a buffer branch with almost none of the friction the client would notice.

---

## 7. Quick Reference

| Situation | Action |
|---|---|
| Client made changes, need them in dev | Triage the diff, then `git merge origin/{username}-replit` into `developer` |
| Before merging dev into `main` | Verify build command, Vercel root directory, and env vars (Section 3 step 4) |
| Dev work ready for client | Merge into `{username}-replit`, push, client pulls in Replit |
| Client broke something | Reset/revert `{username}-replit` to last stable tag |
| Want a safety net before any handoff | Tag `main` first (`git tag -a stable-...`) |
| Client pushes directly to `main` and breaks prod | Reset/redeploy from the auto-generated `pre-deploy-*` tag (Section 6) |

---

## Confirmed Decisions

- **Hosting:** Repo is on GitHub, deployed via Vercel (GitHub → Vercel integration). This SOP's assumptions match the actual setup — no changes needed here.
- **Buffer branch policy:** The client never pulls directly from `main`. All client-facing changes route through `{username}-replit`, giving developers a mandatory review/triage point (Section 3) before anything reaches `main`/production.
- **Force-push / rollback permissions:** Only developers and the PM have permission to force-push or reset `{username}-replit`. Restrict this at the repo level (branch protection rules limiting force-push to a specific team/role) rather than relying on informal agreement, so a client's Replit connection can never itself force-push over history.
