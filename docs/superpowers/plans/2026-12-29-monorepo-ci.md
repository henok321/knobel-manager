# Monorepo CI, Hooks, Renovate & Docs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `henok321/knobel-manager` (the merged `app/` + `service/` monorepo) fully workable: CI, deploys (behind a flag), hooks, Renovate and docs live at the repo root.

**Architecture:** Two path-filtered workflows (`app.yml`, `service.yml`) plus `codeql.yml` at the root replace the per-repo workflows. Deploy jobs use separate GitHub Environments (`app-production`, `service-production`). Live deploys are gated per side by the repo variables `APP_DEPLOY_ENABLED` / `SERVICE_DEPLOY_ENABLED` so the old repos keep deploying until Phase 3. The frontend codegen reads the OpenAPI spec from `service/` instead of a raw GitHub URL. pre-commit at the root owns all git hooks; husky goes.

**Tech Stack:** GitHub Actions, pre-commit, Renovate, pnpm/Vite/Biome (app), Go/Make/Docker/Ansible (service), Firebase Hosting via Workload Identity Federation.

**Spec:** this plan; decisions were made in the session that created it (summarised under Global Constraints).

## Global Constraints

- Work in the worktree `~/git/private/knobel-manager/knobel-manager-ci`, branch `chore/monorepo-ci`. One PR at the end.
- Keep every existing hardening: actions pinned by full SHA with `# vX` comment, `persist-credentials: false`, minimal `permissions`, the "still tip of main" checks, sparse checkout of `firebase.json` in the app deploy job.
- Reuse the exact action SHAs already used in `app/.github` and `service/.github`. New action: `google-github-actions/auth`, pinned to the SHA of its latest v3 release (look it up with `gh api repos/google-github-actions/auth/releases/latest`).
- Environments (already exist, do not create): `app-production` (vars `APP_GCP_WORKLOAD_IDENTITY_PROVIDER`, `APP_GCP_SERVICE_ACCOUNT`, no secrets), `service-production` (vars `SERVICE_VPS_HOST`, `SERVICE_VPS_HOST_KEY`; secrets `SERVICE_DB_PASSWORD`, `SERVICE_FIREBASE_SECRET`, `SERVICE_VPS_SSH_KEY`; only `main` may deploy). GitHub-side names carry the `APP_`/`SERVICE_` prefix; runtime names inside the container/playbook (`DB_PASSWORD`, `FIREBASE_SECRET`) stay unprefixed.
- Repo variables `APP_DEPLOY_ENABLED` and `SERVICE_DEPLOY_ENABLED` (both `false`) gate each side independently: `APP_DEPLOY_ENABLED` the app **live** deploy; `SERVICE_DEPLOY_ENABLED` the service image build/push and deploy. App **PR preview** deploys are NOT gated (they prove WIF works and don't collide with the old repo).
- Docker image name stays `ghcr.io/henok321/knobel-manager-service` (hard-coded; `service/deploy/compose.yaml` depends on it). Never derive it from `github.repository`.
- Go module path stays `github.com/henok321/knobel-manager-service`. Don't rename.
- No Nx/Turbo/workspace tooling. No new dependencies.
- Comments: only a one-line non-obvious *why*.
- Commit messages: Conventional Commits (`ci:`, `chore:`, `docs:`, `build:`).

## Review Focus

- A PR that only touches `app/` must not run service jobs, and vice versa; a change to `service/openapi/openapi.yaml` must run the app's `validate-client` job.
- With both `*_DEPLOY_ENABLED=false`, nothing pushes an image or deploys to production — check every `if:` on build/deploy jobs.
- `secrets.*` of `service-production` must only be referenced in a job with `environment: service-production`; the app deploy job must not reference any secret.
- pre-commit `--all-files` must pass on the whole repo, including `app/` (generic hooks are scoped so they don't suddenly lint app files).
- `pnpm api:gen` from the local spec must produce zero diff on `app/src/store/api.gen.ts`.

---

### Task 1: Root pre-commit replaces husky

**Files:**
- Move: `service/.pre-commit-config.yaml` → `.pre-commit-config.yaml`
- Delete: `app/.husky/`
- Modify: `app/package.json` (remove `prepare` script, `lint-staged` block, `husky` and `lint-staged` devDependencies), `app/pnpm-lock.yaml` (via `pnpm install`)
- Modify: `service/Makefile` only if a target breaks with the moved config

**Interfaces:**
- Produces: `.pre-commit-config.yaml` at root, runnable as `pre-commit run --all-files` from the repo root. Hook ids that CI may `SKIP`: `app-biome`, `app-check`.

- [ ] **Step 1:** `git mv service/.pre-commit-config.yaml .pre-commit-config.yaml`.
- [ ] **Step 2: Re-scope hooks.** Generic hooks (pre-commit-hooks, betterleaks, markdownlint, shellcheck, shfmt, hadolint) get `files: ^service/` (keep existing per-hook patterns, prefixed). Exception: `actionlint` targets `^\.github/workflows/`; `check-yaml`/`check-json`/`end-of-file-fixer`/`trailing-whitespace` may also cover `^\.github/` and root files, but never `^app/`. Path-specific hooks get the `service/` prefix: `^service/openapi/openapi\.ya?ml$`, `^service/deploy/deploy\.yml$` (ansible-lint `args: ["service/deploy/deploy.yml"]`), `^service/deploy/site\.caddy$`, `^service/\.golangci\.ya?ml$`, mbake `--config service/.bake.toml`.
- [ ] **Step 3: Go hooks run inside `service/`.** `govulncheck`, `golangci-lint-config-verify`, `golangci-lint-full` become `entry: bash -c 'cd service && go tool <tool> <args>'` (keep stages, `pass_filenames: false`, `types: [go]`/`files`). `go-test` → `entry: make -C service test`, `validate-openapi` → `entry: make -C service openapi-validate`.
- [ ] **Step 4: App hooks.** Add local hooks: `app-biome` (stage `pre-commit`, `files: ^app/`, `entry: bash -c 'cd app && pnpm exec biome check --write --no-errors-on-unmatched --files-ignore-unknown=true "${@#app/}"' --`, `language: system`) and `app-check` (stage `pre-push`, `files: ^app/`, `entry: pnpm --dir app check`, `pass_filenames: false`, `language: system`). This is what `.husky/pre-commit` (lint-staged → biome) and `.husky/pre-push` (`pnpm check`) did.
- [ ] **Step 5:** Remove husky: delete `app/.husky/`, drop `prepare`, `lint-staged`, and the `husky`/`lint-staged` devDependencies from `app/package.json`; run `pnpm install` in `app/` to update the lockfile. Check `knip` still passes (`pnpm --dir app knip`).
- [ ] **Step 6: Verify.** From repo root: `pre-commit run --all-files` → all hooks pass (Go hooks need Go; `caddy-fmt`/`hadolint-docker` need Docker). `pre-commit run app-check --hook-stage pre-push --all-files` → passes. `grep -rn husky app/` → nothing except `CHANGELOG`-like history, if any.
- [ ] **Step 7: Commit** `build: move git hooks to root pre-commit and drop husky`.

### Task 2: Service CI and CodeQL at the root

**Files:**
- Create: `.github/workflows/service.yml` (from `service/.github/workflows/pipeline.yml`)
- Create: `.github/workflows/codeql.yml`, `.github/codeql/codeql-config.yml` (from `service/.github/...`)
- Delete: `service/.github/workflows/`, `service/.github/codeql/`

**Interfaces:**
- Consumes: root `.pre-commit-config.yaml` (Task 1), `SKIP=app-biome,app-check`.

- [ ] **Step 1: Triggers.** `push` to `main` and `pull_request` with `paths: ["service/**", ".github/workflows/service.yml", ".pre-commit-config.yaml"]` and `paths-ignore` for `service/**/*.md`; keep `workflow_dispatch` with `skipChecks`.
- [ ] **Step 2: Working directory.** `defaults.run.working-directory: service`; `setup-go` with `go-version-file: service/go.mod`, `cache-dependency-path: service/go.sum`.
- [ ] **Step 3: Lint job** runs `pre-commit run --show-diff-on-failure --color=always --all-files` from the repo root (`working-directory: .`) with `env: SKIP: app-biome,app-check`; cache key uses `hashFiles('.pre-commit-config.yaml')`.
- [ ] **Step 4: Image.** `IMAGE_NAME: henok321/knobel-manager-service` (hard-coded), build `context: service`. Build job `if:` additionally requires `vars.SERVICE_DEPLOY_ENABLED == 'true'`.
- [ ] **Step 5: Deploy job.** `environment: name: service-production`, `if:` additionally requires `vars.SERVICE_DEPLOY_ENABLED == 'true'`, `ansible-playbook ... deploy/deploy.yml` runs with `working-directory: service`. Secret/var references already use the `SERVICE_` names.
- [ ] **Step 6: CodeQL.** Same triggers scoped to `service/**` + `.github/**` plus the weekly cron. `make openapi` → `make -C service openapi-generate` (check the actual target name in `service/Makefile`: it is `openapi-generate`). Config `paths`/`paths-ignore` prefixed with `service/`. Go autobuild: if it doesn't find `service/go.mod`, switch to `build-mode: manual` with `go build ./...` in `service/`.
- [ ] **Step 7: Verify.** `actionlint` (via `pre-commit run actionlint --all-files`) passes. `git ls-files service/.github` → only `service/.github/renovate.json` left (removed in Task 4).
- [ ] **Step 8: Commit** `ci: run service pipeline and CodeQL from the monorepo root`.

### Task 3: App CI, local codegen and WIF deploy

**Files:**
- Create: `.github/workflows/app.yml` (from `app/.github/workflows/pipeline.yml`), `.github/actions/setup-project/action.yml` (from `app/.github/actions/...`)
- Modify: `app/src/store/openapi-config.cjs`
- Delete: `app/.github/workflows/`, `app/.github/actions/`

- [ ] **Step 1: Codegen.** `schemaFile` → the local spec `service/openapi/openapi.yaml`, as a path relative to how `rtk-query-codegen-openapi` resolves it (verify empirically). Run `pnpm --dir app api:gen && pnpm --dir app fix`; expected: `git diff --exit-code app/src/store/api.gen.ts` exits 0.
- [ ] **Step 2: Setup action.** `pnpm/action-setup` with `package_json_file: app/package.json`; `setup-node` with `node-version-file: app/.nvmrc`, `cache-dependency-path: app/pnpm-lock.yaml`; `pnpm install --frozen-lockfile` with `working-directory: app`.
- [ ] **Step 3: Triggers.** `push` to `main` and `pull_request` with `paths: ["app/**", "service/openapi/**", ".github/workflows/app.yml", ".github/actions/**"]`, `paths-ignore` for `app/**/*.md`. `defaults.run.working-directory: app`. Artifact upload path `app/dist`; `validate-client` diffs `app/src/store/api.gen.ts`.
- [ ] **Step 4: Deploy job.** `environment: name: app-production`; `permissions` add `id-token: write`. Sparse checkout `app/firebase.json`, artifact downloaded to `app/dist`. Before the Firebase steps: `google-github-actions/auth` with `workload_identity_provider: ${{ vars.APP_GCP_WORKLOAD_IDENTITY_PROVIDER }}`, `service_account: ${{ vars.APP_GCP_SERVICE_ACCOUNT }}`. Both Firebase steps: drop `firebaseServiceAccount`, add `entryPoint: app`. Live step `if:` additionally requires `vars.APP_DEPLOY_ENABLED == 'true'` (the tip-of-main step may be gated the same way). Preview step unchanged otherwise.
- [ ] **Step 5: Verify locally.** `actionlint` passes; `pnpm --dir app check`, `pnpm --dir app test`, `pnpm --dir app build` pass.
- [ ] **Step 6: Commit** `ci: run app pipeline from the monorepo root and deploy via WIF`.

### Task 4: One Renovate config

**Files:**
- Create: `renovate.json` (root)
- Delete: `app/.github/renovate.json`, `service/.github/renovate.json` (and the then-empty `.github` dirs)

- [ ] **Step 1:** Merge both configs. Shared: `config:recommended`, `helpers:pinGitHubActionDigests`, `labels: ["dependencies"]`, `prCreation: immediate`, `dependencyDashboard: true`, `osvVulnerabilityAlerts: true`, the vulnerabilityAlerts block (no release age, no automerge, label `security`), the github-actions digest rule. `enabledManagers`: union of both lists. Per-side rules via `matchFileNames` (`app/**`, `service/**`): app keeps `minimumReleaseAge: 7 days`, `:prHourlyLimit2` behaviour, npm dedupe, weekly `lockFileMaintenance` (Wed before 6am), automerge minor/patch/digest/pin; service keeps `minimumReleaseAge: 3 days`, automerge, gomodTidy, golang-version enabled, indirect-module rule, postgres-major rule with path `service/deploy/compose.yaml`. Keep every `description`.
- [ ] **Step 2: Verify.** `npx --yes --package renovate -- renovate-config-validator renovate.json` → "Config validated successfully".
- [ ] **Step 3: Commit** `chore: merge Renovate configs at the root`.

### Task 5: Root docs and stale references

**Files:**
- Create: `README.md`, `AGENTS.md` (root)
- Move: `app/.codefactor.yml` → `.codefactor.yml` (exclude `app/src/store/api.gen.ts`)
- Modify: references to `knobel-manager-app` / `knobel-manager-service` repos and old CI paths in `app/README.md`, `app/AGENTS.md`, `service/README.md`, `service/AGENTS.md`, `service/DEPLOYMENT.md`

- [ ] **Step 1: Root README** (short): what the project is, layout (`app/`, `service/`), one-line local start per side linking to `app/README.md` / `service/README.md`, CI overview (two workflows, `APP_DEPLOY_ENABLED`/`SERVICE_DEPLOY_ENABLED`, environments, `APP_`/`SERVICE_` naming).
- [ ] **Step 2: Root AGENTS.md** (short): monorepo layout, "read `app/AGENTS.md` or `service/AGENTS.md` for the side you touch", the API contract flow (edit `service/openapi/openapi.yaml` → `make -C service openapi-generate` → `pnpm --dir app api:gen` → one PR), hooks via root pre-commit.
- [ ] **Step 3:** Fix stale references: links to the sibling repo become relative links (`../app`, `../service`); CI/CodeQL/secrets sections point to `.github/workflows/{app,service,codeql}.yml` and the environments; the CodeQL results link points to `henok321/knobel-manager`. Don't rewrite unrelated content.
- [ ] **Step 4: Verify.** `pre-commit run --all-files` passes; `grep -rn "knobel-manager-app\|knobel-manager-service" --include=*.md . | grep -v "ghcr.io\|module\|bin/"` shows only intentional mentions (image name, Go module, history notes).
- [ ] **Step 5: Commit** `docs: add monorepo README and AGENTS.md, update references`.

### Final: PR and CI proof

- [ ] Push `chore/monorepo-ci`, open the PR. Expected on the PR: `app.yml` and `service.yml` (and CodeQL) all run because the PR touches both sides; all green; the app **preview** deploy succeeds — that proves WIF auth end to end. No image push, no production deploy.
