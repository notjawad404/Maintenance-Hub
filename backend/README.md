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

`services:up` starts Redis. Stop it with `pnpm services:down`. Data is kept between runs.

## Checks

```sh
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```
