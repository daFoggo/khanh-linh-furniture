# Debt

Known faults that were there before the change that found them. Each names when to pay it.

- 2026-12-29 Wrong sign-ins are counted in the memory of `web` and forgotten when it restarts (`packages/auth/src/attempts.server.ts`). Pay when an app runs on several servers: count them in Postgres.
- 2026-12-29 `packages/ui` can still show English or a button without a name: the defaults in `packages/ui/src/components/pagination.tsx` and `packages/ui/src/components/sidebar.tsx`, the buttons of `packages/ui/src/components/combobox.tsx`, and `ToastClose` in `packages/ui/src/components/toast.tsx`. No app shows one today. Pay with the hidden boxes of the kit, the next change of `packages/ui`: bring in the required names and the lint rule `no-own-text` of the kit's commit `e4e779e`.
- 2026-12-29 Until Allo has loaded, text stands in the font of the system, which is a little narrower on Windows and has other widths on Linux. A line that is nearly full then breaks in another place, and the page jumps by a line; columns of a table move by up to 14 px (`packages/ui/src/styles/globals.css`). Two sentences were shortened for it, on the FAQ page and on the overview. Pay with the next change of `packages/ui`, or when a third sentence jumps: an `@font-face` for the fallback with `size-adjust` measured from Allo, then lower the sideways limit in `apps/web/e2e/layout-shift.spec.ts`.
