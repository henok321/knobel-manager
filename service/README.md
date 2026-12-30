# Knobel Manager Service

[![Service CI](https://github.com/henok321/knobel-manager/actions/workflows/service.yml/badge.svg)](https://github.com/henok321/knobel-manager/actions/workflows/service.yml)

REST API of Knobel Manager. Architecture, prerequisites and the API contract are in the [root README](../README.md).

## Design

- **OpenAPI-First**: Server interfaces generated from `openapi/openapi.yaml` using `oapi-codegen`
- **Database**: PostgreSQL with GORM, migrations via `goose`
- **Authentication**: Firebase JWT tokens validated on each request
- **Monitoring**: Prometheus metrics at `:9090/metrics`, health endpoints at `:8080/health/live` (liveness) and
  `:8080/health/ready` (readiness); `/version` returns the deployed commit and CI verifies it after each deploy

## Setup

1. Download Firebase credentials
   from [Firebase Console](https://console.firebase.google.com/u/1/project/knobel-manager-webapp/settings/serviceaccounts/adminsdk)
   and save as `firebaseServiceAccount.json`
2. Run setup:

   ```sh
   make setup  # Installs hooks, starts database, runs database migrations, creates .env for local development
   make reset  # Reset docker database, remove .env, uninstall pre-commit hooks (run make setup again)
   ```

## Environment Variables

Required variables (set by `make setup` in `.env` for local development):

| Variable           | Description                                                        |
|--------------------|--------------------------------------------------------------------|
| `FIREBASE_SECRET`  | Base64-encoded Firebase service account JSON                       |
| `ENVIRONMENT`      | Environment name (`local` for debug logging, otherwise info level) |
| `DATABASE_URL`     | PostgreSQL connection string                                       |
| `DB_MIGRATION_DIR` | Directory for database migrations                                  |

## Development

```sh
set -o allexport             # Export all variables
source .env                  # Load environment variables
go run cmd/main.go           # Start API server (localhost:8080)
set +o allexport             # Disable exporting variables

# Only needed when OpenAPI spec changes:
make openapi-generate        # Regenerate server code from spec
```

## Code Quality

```sh
make lint                   # Run golangci-lint only (fast)
make lint-all               # Run all root pre-commit hooks (includes the app's; needs app/node_modules)
make test                   # Run tests
```

## Build & Deploy

```sh
make build                  # Build binary (GIT_SHA=<sha> embeds the commit served at /version)
set -a
source .env
set +a
./bin/knobel-manager-service    # Run binary (requires sourced .env)
```

Deployment happens automatically via GitHub Actions on push to main when `SERVICE_DEPLOY_ENABLED` is `true`. Server
setup, TLS, backups and rollback are documented in [DEPLOYMENT.md](DEPLOYMENT.md).

## Maintenance

```sh
make update                  # Update Go modules
make clean                   # Remove build artifacts
make help                    # List all Makefile targets
```
