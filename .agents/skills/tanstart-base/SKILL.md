---
name: tanstart-base
description: How this TanStack Start monorepo is built - where code goes, features, server functions, loaders and queries, URL filters, sign-in and permissions, the database, tests. Use before adding or changing anything in apps or packages, including a new page, form, list, server route or a bug fix there, even when the request does not mention conventions. Also use to answer where code belongs in this repo.
---

# Work in this base

This is TanStack Start, not Next.js. Loaders also run in the browser, server functions are public endpoints, and there are no server components in use here.

Find your task, read that section, then load the TanStack skill if you need the API itself: `pnpm exec intent load <id>`. When it disagrees with our docs or lint, the repo wins.

| Task | How we do it | Read | TanStack skill |
| --- | --- | --- | --- |
| Decide where code goes | feature folder; routes combine features; a feature never imports another | [structure](../../../docs/project-structure.md) | |
| Change something shared | `pnpm graph impact <file>` lists every file that depends on it | [reach](../../../docs/project-structure.md#see-what-a-change-reaches) | |
| Add a feature or page | `schemas` → `server` → `functions` → `queries` → `components` → route | [steps](../../../docs/add-a-feature.md) | `@tanstack/start-client-core#start-core/server-functions` |
| Load page data | await `context.queryClient.query(options)` in the loader, read with `useSuspenseQuery` | [load a page](../../../docs/data.md#load-a-page) | `@tanstack/react-router#compositions/router-query` |
| Load slower, less important data | start the query without awaiting, read with `useQuery` | [secondary data](../../../docs/data.md#load-secondary-data) | |
| Filter, sort or page a list | URL search params, `loaderDeps`, stripSearchParams; defaults from `schema.parse({})` | [filters](../../../docs/data.md#keep-filters-in-the-url) | `@tanstack/router-core#router-core/search-params` |
| Save something | mutation options that return `invalidateQueries` | [write](../../../docs/data.md#write) | |
| Build a form | `useAppForm` with the server function's schema; the mutation owns pending and failure | [forms](../../../docs/forms.md#build-a-form) | |
| Confirm an action | `toast.add` for success only; failures stay next to the form | [toast](../../../docs/forms.md#confirm-with-a-toast) | |
| Show what the server rejects | `fieldErrors(error, { field: { code: message } })` from `onSubmitAsync` | [rejected fields](../../../docs/forms.md#show-what-the-server-rejects) | |
| Handle not found, redirect, failure | throw `notFound()`, `redirect()` or an `ApiError` with `status` and `code`; `orUnavailable` around each call of the database | [errors](../../../docs/data.md#errors) | `@tanstack/router-core#router-core/not-found-and-errors` |
| Require a signed-in user | `requireStaff` on the function; `routes/_authed/` for the page | [protect data](../../../docs/auth.md#protect-data) | |
| Let only owners do it | `requireOwner` on the function | [protect data](../../../docs/auth.md#protect-data) | |
| Load a script, style or image from elsewhere | change the policy in `packages/core/src/request/middleware.ts` | [policy](../../../docs/operations.md#content-security-policy) | |
| Add a server route | a `.ts` file in `routes/`; guard all its handlers | [guard](../../../docs/auth.md#protect-a-server-route) | `@tanstack/start-client-core#start-core/server-routes` |
| Build, change or review what users see | skill `ui-flow`: build, compare with `prototype/` in pictures, then test | [user interface](../../../docs/ui.md) | |
| Add a shared component | shadcn into `packages/ui`; a new look is a variant there | [shared component](../../../docs/ui.md#add-or-change-a-shared-component) | |
| Show text | a message in `messages/vi.json` of the app, or of `packages/core` when both apps show it; then `m.key()`; server functions return codes | [text](../../../docs/language-and-search.md#write-text) | |
| Link to the other app, or send someone back | a plain `href`; `location.publicHref` to return, checked with `safeReturnTo` | [links](../../../docs/language-and-search.md#link-to-a-page) | |
| Make a page public | `publicPage()` in `head`, its path in the sitemap | [search](../../../docs/language-and-search.md#let-search-engines-find-a-page) | |
| Change a color, a size or a corner | a token in `globals.css`, then `pnpm --filter ui tables`; the site is light only | [tokens](../../../docs/ui.md#tokens) | |
| Build or run the Docker image | `docker build -t web .`, then `bash tooling/check-image.sh web`; `… dashboard dashboard` for the second app | [image](../../../docs/operations.md#docker-image) | |
| Read or change the database | a function in `packages/db`, called from the feature's `server.ts` | [database](../../../docs/database.md) | |
| Test | failing test first; e2e on a real database with its own people | [testing](../../../docs/testing.md) | |

## Rules lint cannot check

Read [the rule card](../../../.claude/rules/features.md). Reviews fail on these most.

## Before you finish

1. After adding a route, run `pnpm dev` or a build: it regenerates `routeTree.gen.ts`, which you never edit.
2. `pnpm check && pnpm knip && pnpm test`
3. The e2e files that open what you changed. The whole suite runs in CI.
4. Use the `verify-web` skill to open what you changed, and add a row to its feature map for a new feature.
