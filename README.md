# Kaizen Shop

Anime merchandise store and community platform for Azerbaijan: a Next.js storefront and admin panel, and a Spring Boot REST API.

## Layout

| Path | What it is |
|---|---|
| `apps/web` | Next.js storefront (`az`, `ru`, `en`) and the admin panel under `/admin` |
| `apps/api` | Spring Boot REST API, PostgreSQL, Redis, Liquibase |
| `docs` | Architecture, design specification, motion system |
| `scripts` | Repository checks and the production stack smoke test |

## Requirements

Node 24, pnpm 11, Java 21, Docker.

## Run it locally

Start PostgreSQL, Redis and a local S3-compatible storage:

```bash
docker compose up -d
```

Start the API on port 8080:

```bash
pnpm dev:api
```

In a second terminal, start the web app on port 3000:

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev:web
```

The API reads its settings from the environment; `apps/api/.env.example` lists them. A local run needs none of them, because the `local` profile has defaults that match `compose.yaml`. A local start seeds clearly marked demo data.

## Checks

```bash
pnpm check:no-comments
pnpm check:design
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:api
```

## Deployment

The production stack is `docker-compose.prod.yml`, written for Coolify. See [docs/deployment.md](docs/deployment.md).

## Working here

Read [CLAUDE.md](CLAUDE.md) first, then [docs/architecture.md](docs/architecture.md), [docs/design-spec.md](docs/design-spec.md) and [docs/motion-system.md](docs/motion-system.md). Work is tracked on the Kaizen Shop GitHub Project.
