# Knobel Manager

[![App CI](https://github.com/henok321/knobel-manager/actions/workflows/app.yml/badge.svg)](https://github.com/henok321/knobel-manager/actions/workflows/app.yml)
[![Service CI](https://github.com/henok321/knobel-manager/actions/workflows/service.yml/badge.svg)](https://github.com/henok321/knobel-manager/actions/workflows/service.yml)
[![CodeQL](https://github.com/henok321/knobel-manager/actions/workflows/codeql.yml/badge.svg)](https://github.com/henok321/knobel-manager/actions/workflows/codeql.yml)
[![CodeFactor](https://www.codefactor.io/repository/github/henok321/knobel-manager/badge)](https://www.codefactor.io/repository/github/henok321/knobel-manager)

Tournament manager for the dice game "Knobeln" (aka "Schocken"): a React web app and a Go REST API in one repository.

## Architecture

```mermaid
graph TB
    App[Web App<br/>React, Firebase Hosting]
    Firebase[Firebase Auth]
    API[Service<br/>Go REST API :8080]
    DB[(PostgreSQL)]
    Metrics[Prometheus metrics<br/>:9090]
    App -->|Sign in| Firebase
    Firebase -->|JWT| App
    App -->|HTTP + JWT bearer token| API
    API -->|Validate JWT| Firebase
    API -->|SQL| DB
    API -->|Export| Metrics
```

## Layout

- [`app/`](app/README.md): React 19 + TypeScript + Vite frontend, deployed to Firebase Hosting
- [`service/`](service/README.md): Go API with PostgreSQL, deployed to a VPS via Docker and Ansible

## Prerequisites

- Node 26 (`app/.nvmrc`) with corepack enabled; Node 26 no longer bundles it: `npm install -g corepack && corepack enable`
- [Go](https://go.dev/doc/install), [Docker](https://docs.docker.com/get-docker/) and
  [pre-commit](https://pre-commit.com/) for the service and the Git hooks
- Firebase service account credentials for the service, see [service/README.md](service/README.md#setup)

## Local start

```bash
(cd app && pnpm install && pnpm local)                                            # see app/README.md
(cd service && make setup && set -a && . ./.env && set +a && go run cmd/main.go)  # see service/README.md
```

Run pnpm inside `app/`: corepack picks the pinned pnpm version from `app/package.json`, and `pnpm -C app` would run the
global one and fail.

## API contract

`service/openapi/openapi.yaml` is the single source of truth: the service generates its Go server code from it, the app
its RTK Query client. To change the API:

1. Edit `service/openapi/openapi.yaml`
2. `make -C service openapi-generate`
3. `(cd app && pnpm api:gen)`
4. Commit all of it in one PR

CI fails if either generated side is out of date.

## CI

Two path-filtered GitHub Actions workflows and CodeQL live in `.github/workflows/`:

- `app.yml` runs on `app/**` and `service/openapi/**`: audit, lint, test, client drift check, build, Firebase deploy.
- `service.yml` runs on `service/**`: OpenAPI validation, pre-commit, tests, image build, Ansible deploy.
- `codeql.yml` analyzes the Go service and the workflows.

Live deploys (and the service image push) are gated per side by the repository variables `APP_DEPLOY_ENABLED` and `SERVICE_DEPLOY_ENABLED`. Deploy
jobs use the GitHub Environments `app-production` and `service-production`; all variables and secrets there carry an
`APP_` or `SERVICE_` prefix. App PR previews deploy without the flag. Details are in `service/DEPLOYMENT.md` and the
workflows.

## Hooks and dependencies

Git hooks are defined once in the root `.pre-commit-config.yaml`; `make -C service setup` installs them. Renovate is
configured in `renovate.json`.

## License

MIT, see [LICENSE](LICENSE).
