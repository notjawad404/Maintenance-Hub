# Backend

NestJS API for Maintenance Hub.

## Setup

Requires Node 26+, pnpm and Docker Desktop.

```sh
pnpm install
cp .env.example .env
```

Fill in `.env` with the connection details of the Supabase development project, then:

```sh
pnpm services:up
pnpm start:dev
```

`services:up` starts Redis and a throwaway Postgres for tests. Stop them with `pnpm services:down`. Redis data is kept between runs; test data isn't.

Check that everything is connected at http://localhost:3000/health. All other routes start with `/api`.

## Background worker

Slow work runs in a separate process that takes jobs from Redis queues. Start it in a second terminal while `pnpm start:dev` is running, because it uses the same build:

```sh
pnpm start:worker:dev
```

It logs `Heartbeat` once a minute. In production, run `pnpm start:worker:prod` next to `pnpm start:prod`.

## Database

Change `prisma/schema.prisma`, then run `pnpm db:migrate --name <change>` to create and apply a migration, and `pnpm db:generate` to update the client.

## Checks

GitHub Actions runs these on every push that changes the backend. The e2e tests need `pnpm services:up` first.

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```
