# Debt

Known faults that were there before the change that found them. Each names when to pay it.

- 2026-12-29 Wrong sign-ins are counted in the memory of `web` and forgotten when it restarts (`packages/auth/src/attempts.server.ts`). Pay when an app runs on several servers: count them in Postgres.
