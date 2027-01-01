# Text, addresses and search engines

There is one language, Vietnamese. An address has no language in it.

## Write text

Every text a visitor reads is a message in `messages/vi.json` of the app. A text that both apps show stands once, in `packages/core/messages/vi.json`, which each app reads before its own. Only a text that differs on purpose, such as `error_home`, has the same key in both apps. `pnpm test` checks all of this. Then call it:

```tsx
import { m } from "@/paraglide/messages"

;<h1>{m.home_hello({ name })}</h1>
```

`pnpm dev`, `pnpm check`, `pnpm test` and `pnpm build` compile the messages into `src/paraglide`, which git ignores. [Paraglide](https://paraglidejs.com/) documents plurals and other variants. We keep it for one language because it checks the name of each text and of the values in it, and sends a page only the texts it uses.

A server function returns a code or `null`, and the page chooses the text.

`packages/ui` holds no text. Give its components their text as props.

## Show a date

Format it with `vi-VN` and a fixed time zone, `Asia/Ho_Chi_Minh`, in one place for each app. The server and the browser must use the same zone, or the page changes after it loads.

## Link to a page

- Use `<Link to>` and `redirect({ to })` inside an app, and a plain address such as `href="/login"` for the other app.
- To send someone back to a page later, store `location.publicHref`: it starts with the `/dashboard` of its app, and `location.href` does not.
- Check an address from a visitor with `safeReturnTo`: `//evil.test` is another site.

Vietnamese pages once stood under `/vi` and `/dashboard/vi`. `movedAddress` in `packages/core/src/request/old-address.ts` sends such an address to the new one for good, with its query. Do not name a route `vi`.

## Let search engines find a page

A page is `noindex` until its route asks for more:

```tsx
export const Route = createFileRoute("/pricing")({
  head: () =>
    publicPage({
      path: "/pricing",
      title: m.pricing_title(),
      description: m.pricing_description(),
    }),
})
```

`publicPage` adds the canonical link and the Open Graph tags. Give it `image` when the page has a photo to share, and `facts`, a list with one block for each schema.org record; the router escapes them. Add the same path to `src/lib/sitemap.server.ts` in the same change, never earlier: a test opens every address of the sitemap. For pages from the database, `listSitemap` of `@workspace/db/sitemap` says which kinds, products and rooms are shown. Full URLs come from `APP_URL`, so a forged `Host` header cannot change them.

`robots.txt` blocks nothing: a crawler has to open a page to read its `noindex`.
