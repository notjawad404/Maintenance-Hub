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

## Database

Change `prisma/schema.prisma`, then run `pnpm db:migrate --name <change>` to create and apply a migration, and `pnpm db:generate` to update the client.

## Checks

The e2e tests need `pnpm services:up` first.

```sh
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```
