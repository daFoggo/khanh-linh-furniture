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

`publicPage` adds the canonical link, the Open Graph tags and the image of the shop for shared links. Give it `image` when the page has one of its own, and `facts`, a list with one block for each schema.org record; the router escapes them. End each title but that of the home page with the name of the shop: `titled(…)`. Keep it within 60 characters with the sample data, and never cut a name that staff typed.

For a page that reads the database, make these words in the feature's `server.ts`, return them as `page`, and give them to `pageHead`. What `head` itself imports is in the script that every visitor loads first, and that script has a limit.

Facts say only what the page shows. A sample phone number or address must not reach them: ask `isSampleValue` of `@workspace/db/sample-values`.

Add the same path to `src/lib/sitemap.server.ts` in the same change, never earlier: a test opens every address of the sitemap. For pages from the database, `listSitemap` of `@workspace/db/sitemap` says which are shown, when each was last edited and which photos it has. A list has no date. Add a row for each new kind of page to the table in `apps/web/e2e/seo.spec.ts`. Full URLs come from `APP_URL`, so a forged `Host` header cannot change them.

`robots.txt` blocks nothing: a crawler has to open a page to read its `noindex`.

## Draw the image of a shared link

Zalo and Facebook show a picture of 1200 × 630 beside a link. `/anh/chia-se/<kind>/<slug>-<version>.jpg` draws it when it is asked for, in `apps/web/src/lib/draw-share-image.server.ts`: a product without its background stands on the shape of its kind, and a real photo is cut at its focus. The version follows everything that is drawn, so a browser and Cloudflare keep the answer for a year; an old version leads to the new one. One image is drawn at a time and four wait: the next one gets a 503 that nobody keeps.

Every other page shares `public/chia-se-v1.jpg`. Apps keep a picture by its address, so give a new one a new name.

The icons in `public/` are made once from [mark.svg](sdlc/2027-01-02-seo/mark.svg). The dashboard has the same `favicon.ico`.
