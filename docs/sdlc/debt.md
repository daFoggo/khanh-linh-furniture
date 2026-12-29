# Debt

Known faults that were there before the change that found them. Each names when to pay it.

- 2026-12-29 Wrong sign-ins are counted in the memory of `web` and forgotten when it restarts (`packages/auth/src/attempts.server.ts`). Pay when an app runs on several servers: count them in Postgres.
- 2026-12-29 `packages/ui` can still show English or a button without a name: the defaults in `packages/ui/src/components/pagination.tsx` and `packages/ui/src/components/sidebar.tsx`, the buttons of `packages/ui/src/components/combobox.tsx`, and `ToastClose` in `packages/ui/src/components/toast.tsx`. No app shows one today. Pay with the hidden boxes of the kit, the next change of the components in `packages/ui`: bring in the required names and the lint rule `no-own-text` of the kit's commit `e4e779e`.
