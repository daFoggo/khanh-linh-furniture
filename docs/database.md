# Database and photos

`packages/db` holds the tables, the accounts and sessions, the way to save, the price a visitor pays and the photos. Both apps use the same Postgres.

## Start

```bash
docker compose up -d --wait
cp packages/db/.env.example packages/db/.env
pnpm --filter @workspace/db migrate
pnpm --filter @workspace/db create-owner <email> # prints the password once
pnpm --filter @workspace/db import-sample # the products of prototype/, only into an empty database
```

`pnpm test` needs this Postgres too. Each test file makes its own database and drops it.

## Change a table

1. Change `packages/db/src/schema.server.ts`.
2. Run `pnpm --filter @workspace/db generate --name <what>`. It writes a file in `packages/db/migrations/`. Read it; never edit one that is on `main`.
3. A new table needs a line in `grants` in `packages/db/src/migrate.server.ts`, or the apps cannot read it. Give `delete` only to parts of something else, such as the colours of a product: everything with an address of its own is hidden, not deleted.
4. Run `migrate`. It can run again at any time, and a file that fails leaves nothing behind.

The apps sign in with their own account, `DATABASE_URL`. Only `migrate` uses the owner of the tables, `DATABASE_ADMIN_URL`.

In production the same command is an image: `docker build --target ops -t ops .`, run once before the new version of the apps. It also holds [`create-owner`](auth.md#accounts).

## Save

- Everything that people edit is saved through `createWithHistory` and `saveWithHistory` in `packages/db/src/history.server.ts`. They lock the row, compare the version that the person had open, and write the whole content to `revision` in the same transaction. Nothing else writes there.
- A save answers `"stale"` when somebody saved since. A write that returns `{ refused: "slug-taken" }` undoes the whole transaction, and the save answers `"slug-taken"`.
- A restore is a new save of an old revision. It changes the content only: the address, the place in the list and whether it is hidden stay.
- Colours, sizes and variants keep their id when they are renamed, so that something else may point to them.
- A price for a visitor comes from `salePrice` with `discounts`, never from `variant.price` alone.

### Save a new kind of content

`packages/db/src/faqs.server.ts` is the example.

1. Give the table `id` and `version`, and add its name to `entities` in `packages/db/src/history.ts`. `generate` then changes the check on `revision.entity`.
2. Put the shape of its content in `packages/db/src/content.ts`. The form, the server function and the restore all read that one shape.
3. Write `create`, `save` and `restore` with the two functions above. A restore parses the old revision with the shape, and answers `"unreadable"` when it no longer fits.

When you change a shape, old revisions stay as they were. Give a new field a default, so that they can still be read, or accept that they are refused.

### Recreate the development database

Do this when the database was filled before a migration that added history or settings: the rows from before have no first revision. It deletes everything in the development database.

```bash
docker compose down --volumes
docker compose up -d --wait
```

Then repeat [Start](#start) from `migrate`.

## Read for visitors

`packages/db/src/shop.server.ts` (`@workspace/db/shop-reader`) is the only way a page for visitors reads goods. `readProduct` and `listFaqs` are for the dashboard: they also give drafts and hidden rows.

- Every read of products uses the one condition `isShown`: published and not hidden. A new read starts from it, and gets a case in the test "a draft or a hidden product shows nowhere" in `packages/db/src/__tests__/shop.test.ts`.
- `offers` holds the variants that count, with their price after the discount. While one variant is for sale, sold-out ones count for no price and no filter. A card, a filter and a product page take their price from the same `salePrice`, and their main photo from the same `mainPhoto`. A colour without a variant is left out everywhere, in the search and with its photos too.
- `openingColourId` of a card is the colour that `pickVariant` takes when nobody chose one. Compare it with the colour that the card shows before you leave `?mau=` out of a link.
- `sharePath` is the address of the share image of a product, a category, a room or an article. `shareImagePath` in `packages/db/src/share-image.server.ts` makes it, on the server only; it changes with everything that is drawn. Raise `layoutVersion` there when the drawing changes. `readShareSource` reads what the image shows, and must make the same address: a test compares them.
- `now` is a parameter of everything that depends on the day.
- A product stays in a search only when it has every word. `parseSearch` takes the price and the sale out of the sentence; each spelling of a price is a line in `packages/db/src/__tests__/search.test.ts`, and a range that makes no sense is dropped, not turned around. A typed accent has to fit, unless nothing fits; the last word may be the start of a word. The rank is: whole words, then the name, the category, the material and the colours.
- An article shows while it is published and not hidden, the one condition `isShownPost`. A draft, a hidden one and an unknown address give the same answer.
- What the browser needs too is in `@workspace/db/shop`, `@workspace/db/search` and `@workspace/db/opening`, without the database.

`packages/db/src/__tests__/shop-speed.test.ts` measures the reads with 1,000 products, after all other tests of the package. It tries again when the machine is busy, and shows the query plan when a read stays above 100 ms. The text for the search is made in each query; store it in a column when that test gets near its limit.

## Articles

`post.content` is the JSON of the editor. `packages/db/src/post.ts` is the one list of what it may hold, and refuses anything else instead of dropping it: blocks, marks, attributes, and the limits of blocks, characters, product cards and list levels. `isSafeHref` in `packages/db/src/href.ts` decides which links are allowed, when an article is saved and again when it is shown.

- A new kind of block needs a line in the schema, in the editor of `apps/dashboard/src/features/posts`, and in `article-text.tsx` of `apps/web`. No HTML is stored or rendered.
- Photos and products in the text are ids without a foreign key. That holds because neither is ever deleted. A save refuses an id that does not exist, and a reader sees the price of the moment, without the cards of hidden goods.
- A table counts as one block and one for each row: at most 6 columns and 50 rows, no merged cells, text only, and the first row is the header. A release that does not know a kind of block cannot show an article that has one, so ship the reading of a new kind before the button that makes it.
- `author_name` and `author_note` are optional; an article without them is by the shop. The day it was updated is the newest save or restore in its history after it was published, on another day in Vietnam. Hiding it and showing it again does not count.
- Content in the table that no longer fits the schema is an error with the id of the article in the log, not a 404.
- The address is fixed at the first publishing; a restore does not change it.

## Photos

`storePhoto` checks what is in the file, not its name, resizes one photo at a time, of at most 52 million pixels, and writes smaller copies. `photoWidths` says which ones exist, `photoUrl` builds `/anh/<id>-<width>.webp` for both apps without reading the environment, and `isPhotoFile` accepts only those resized names.

Photos are read and written only through a `PhotoStore` from `packages/db/src/photo-store.server.ts` (`@workspace/db/photo-store`). `readPhotoStore` in `packages/db/src/env.server.ts` picks the folder `DATA_DIR` or a [bucket on R2](operations.md#photos-on-r2) when the server starts. Both hold `originals/<id>` and `photos/<id>-<width>.webp`. A store answers `null` for a photo that it does not have and throws for everything else, so a bucket that is down is a server error and never a 404. The row in the table `photo` is added only after every file is stored.

`photos/` is served at `/anh/$file` by `apps/web/src/routes/anh.$file.ts` with immutable caching; `originals/` is never served, since an original can hold the place it was taken.

`apps/dashboard/src/routes/api/photos.ts` receives uploads at `POST /dashboard/api/photos` behind `staffRoute`: one file per request, streamed up to 25 MB within 2 minutes, at most six in flight at once. Only `apps/dashboard` imports `@workspace/db/photos`. `apps/web` has `sharp` too, but only to draw [share images](language-and-search.md#draw-the-image-of-a-shared-link).

An app that imports `@workspace/db/photos` or `sharp` must keep `sharp` out of its bundle, or its image starts without it. In its Vite config:

```ts
environments: { ssr: { resolve: { external: ["sharp"] } } },
// and among the options of nitro()
traceDeps: ["sharp*"],
```

## Drizzle patch

`patches/` changes `transaction` of `drizzle-orm`. Without it, a transaction whose `begin` fails never gives its connection back: ten of those after a restart of Postgres, and the app cannot reach the database until somebody restarts it. It also hid the error that mattered behind the one of `rollback`.

It also changes the error of a failed query. Drizzle writes every value into its text, so an outage would copy emails and password hashes into the log. The patched text has the statement and the reason, never the values.

Drizzle 1.0 has the fix for `transaction` (read in `1.0.0-rc.6`). Look there again for the text of the error before you drop the patch. Until then, an upgrade makes pnpm stop with `ERR_PNPM_UNUSED_PATCH`. Delete the patch and its line in `pnpm-workspace.yaml`, then run `packages/db/src/__tests__/client.test.ts`: when it is red, make the change again with `pnpm patch drizzle-orm`.
