# Maintenance Hub

Maintenance request SaaS for landlords, tenants and contractors.

## Setup

Install the Git hooks once, in this folder:

```sh
pnpm install
```

Before each commit, they format and lint the staged files and check that the message follows [Conventional Commits](https://www.conventionalcommits.org), such as `feat(backend): add ticket search`.

Then set up the [backend](backend/README.md).
