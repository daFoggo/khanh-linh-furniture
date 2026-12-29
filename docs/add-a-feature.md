# Add a feature

Pages for signed-in people live in `apps/dashboard`, public ones in `apps/web`. In the dashboard, `features/password` is the smallest complete example, and `features/accounts` shows a list, drawers and a form whose [fields the server can reject](forms.md#show-what-the-server-rejects). `features/faqs` is the one to copy for content that keeps a history: it saves by version, says when [somebody else saved first](forms.md#when-somebody-else-saved-first), and restores through `HistoryDialog`. Create only the files you need, in this order.

1. **`schemas.ts`**: a `zod/mini` schema for every input, or the one of `packages/db` when it has it.
2. **`server.ts`**: read and write the data, through `db` from `@workspace/db/instance`. Wrap each call in `orUnavailable` from `@workspace/auth/unavailable`: a database that does not answer then gives 503 and not a fault of ours.
3. **`functions.ts`**: one server function per action. Use `GET` to read and `POST` to write, add `.validator(schema)` when it takes input, and give it [the right guard](auth.md#protect-data) when it needs a user.
4. **`queries.ts`**: options for each read and each write. Components and loaders use these and never call a server function directly. [Why](data.md#call-server-functions-through-queries).
5. **`components/`**: the page, or its parts when the page combines features: then the page itself lives in its route. Read with `useSuspenseQuery`, write with `useMutation`, from a [form](forms.md).
6. **A route** that awaits the main query and renders the page. Put it under `routes/_authed/` when guests should sign in first, and [add it to the menu](apps.md#add-a-page-to-the-dashboard).
7. **Tests** for the logic that can break, and a line for the page in the list of `apps/web/e2e/layout.spec.ts`, which measures that nothing is cut. See [Testing](testing.md#what-to-test-where).

A route that shows data of the visitor also sends `private, no-store`, so that no cache serves it to someone else:

```tsx
export const Route = createFileRoute("/me")({
  loader: async ({ context }) => {
    await context.queryClient.query(myItemsQuery)
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: MyPage,
})
```

Routes under `_authed` inherit that header.

## Add a detail page

Name the two routes `tasks.index.tsx` and `tasks.$taskId.tsx`. With `tasks.tsx` beside `tasks.$taskId.tsx`, the list becomes the frame of the detail page, and `/tasks/7` shows the list.

Check the id in the server function, not only in the route, and answer a wrong one like a missing one:

```ts
export const getTask = createServerFn({ method: "GET" })
  .validator(z.string())
  .middleware([requireStaff])
  .handler(({ data }) => {
    const id = taskIdSchema.safeParse(data)
    if (!id.success) throw notFound()
    return readTask(id.data)
  })
```

## Check it

1. `pnpm check && pnpm knip && pnpm test`
2. The e2e files that open the new page or call the new function: `pnpm --filter web exec playwright test <file>`.
3. Open the page by its URL and by a link, then try one wrong input. The `verify-web` skill has the steps.
