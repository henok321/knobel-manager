# AGENTS.md

Monorepo for Knobel Manager: `app/` is the React/Vite/pnpm frontend on Firebase Hosting, `service/` is the Go backend
on a VPS via Docker/Ansible. Read `app/AGENTS.md` or `service/AGENTS.md` for the side you touch; this file covers only
what spans both.

## Layout

- `app/` — pnpm only; CI in `.github/workflows/app.yml`.
- `service/` — Go, Makefile, Docker, Ansible; CI in `.github/workflows/service.yml`.
- `.github/` — workflows, composite actions and CodeQL config. `codeql.yml` covers the service and the workflows.

## API contract

`service/openapi/openapi.yaml` is the single source: the service generates its Go server code from it and the app
generates its RTK Query client from the same file. To change the API:

1. Edit `service/openapi/openapi.yaml`
2. `make -C service openapi-generate`
3. `cd app && pnpm api:gen` (run pnpm inside `app/`, so corepack picks the pinned pnpm version)
4. Commit all of it in one PR

A stale app client fails the `validate-client` job; a stale server generation fails `validate-openapi`.

## Hooks and CI

Hooks live once in the root `.pre-commit-config.yaml`; `make -C service setup` installs them for the whole repo. Run
`pre-commit run --all-files` before committing (app hooks need `app/node_modules`). The heavier checks (`pnpm check`,
`make -C service test`, `openapi-validate`) only run on the push stage: `pre-commit run --all-files --hook-stage pre-push`.
Root markdownlint skips `app/` and `docs/superpowers/`.
Workflows ignore `*.md` changes, so a markdown-only change runs no CI; markdownlint catches it only in the local hook.

`app.yml` also triggers on `service/openapi/**`, so spec changes run app CI too. `service.yml` triggers only on its own
workflow file under `.github/`, so a change to `app.yml` alone does not redeploy the service (and actionlint checks it
only in the local hook). Live deploys are gated by
`APP_DEPLOY_ENABLED` / `SERVICE_DEPLOY_ENABLED`, see `README.md`.
