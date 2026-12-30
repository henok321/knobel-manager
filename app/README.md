# Knobel Manager App

[![App CI](https://github.com/henok321/knobel-manager/actions/workflows/app.yml/badge.svg)](https://github.com/henok321/knobel-manager/actions/workflows/app.yml)

Web frontend of Knobel Manager. Architecture, prerequisites and the API contract are in the [root README](../README.md).

## Software Stack

- **React 19**: UI framework with modern hooks and concurrent features
- **TypeScript**: Type-safe JavaScript with strict mode enabled
- **Redux Toolkit (RTK Query)**: Server-state management; endpoints and types generated from the backend OpenAPI spec
- **Mantine UI v9**: Component library with built-in theming
- **Firebase v12**: Hosting and authentication with JWT tokens
- **Vite**: Build tool and dev server
- **React Compiler**: Automatic memoization — no manual `React.memo`/`useMemo`/`useCallback`

## Setup

```bash
nvm install && nvm use
pnpm install
```

## Development

```bash
pnpm local         # Dev server, /api → localhost:8080 (requires a local backend)
pnpm local:remote  # Dev server, /api → the production API: everything you do writes real data
```

## Build & Deploy

```bash
pnpm build   # Production build
pnpm deploy  # Build + Firebase deploy
```

## Code Quality

```bash
pnpm fix    # Auto-fix linting and formatting (runs on pre-commit)
pnpm check  # tsc + biome + i18next checks (status, lint, extract --ci)
pnpm test   # Run tests
pnpm knip   # Check for unused files/dependencies
```

## Translations

The default locale is `en`. The config `src/i18n/i18next.d.ts` enforces type safety for the default locale as a single
source of truth. Other locales are checked with `i18next-cli status`.

```bash
pnpm exec i18next-cli extract                      # Apply drift (sort, remove unused)
pnpm exec i18next-cli status de --hide-translated  # Show missing keys per namespace
```

## Maintenance

Renovate keeps dependencies up to date.

```bash
pnpm up -i   # Update dependencies interactively
pnpm clean   # Remove node_modules and dist
```
