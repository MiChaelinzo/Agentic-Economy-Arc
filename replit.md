# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

- **API Server** (`artifacts/api-server`, preview path `/api`): Shared Express backend.
- **Canvas** (`artifacts/mockup-sandbox`, preview path `/__mockup`): Design/mockup workspace.
- **Arc Nanopayments Demo** (`artifacts/arc-nanopayments-demo`, preview path `/`): React/Vite hackathon demo for Arc USDC nanopayments with sub-cent products, 50+ settlement events, transaction feed, and margin/gas-cost economics.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Arc Nanopayments Demo Notes

- Backend routes live in `artifacts/api-server/src/routes/nanopayments.ts` under `/api/nanopayments/*`.
- OpenAPI contract for the demo lives in `lib/api-spec/openapi.yaml`; run codegen after contract changes.
- The demo currently uses deterministic in-memory Arc Testnet-style USDC settlement events so the product can be previewed without Circle/Arc credentials. No Replit integration for Circle was available in this environment.
- To make the submission fully onchain, replace the transaction creation internals with Circle Wallets/Nanopayments/x402 calls and store returned Arc transaction hashes.

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
