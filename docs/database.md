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

- `saveProduct` gets the version that the person had open. It answers `"stale"` when somebody saved since, `"slug-taken"` when another product has the address, and `"no-main-photo"` when a published product would lose its last main photo. In each case it changes nothing.
- Every save writes the whole product to `revision`. A restore is a new save of an old one, and the product keeps the address it has now.
- Colours, sizes and variants keep their id when they are renamed, so that something else may point to them.
- A price for a visitor comes from `salePrice` with `discounts`, never from `variant.price` alone.

## Photos

`storePhoto` checks what is in the file, not its name, and writes smaller copies. `photoWidths` says which ones exist. `DATA_DIR/photos` may be served; `DATA_DIR/originals` may not, since an original can hold the place it was taken.

An app that imports `@workspace/db/photos` must keep `sharp` out of its bundle, or its image starts without it. In its Vite config:

```ts
environments: { ssr: { resolve: { external: ["sharp"] } } },
// and among the options of nitro()
traceDeps: ["sharp*"],
```

## Drizzle patch

`patches/` changes `transaction` of `drizzle-orm`. Without it, a transaction whose `begin` fails never gives its connection back: ten of those after a restart of Postgres, and the app cannot reach the database until somebody restarts it. It also hid the error that mattered behind the one of `rollback`.

It also changes the error of a failed query. Drizzle writes every value into its text, so an outage would copy emails and password hashes into the log. The patched text has the statement and the reason, never the values.

Drizzle 1.0 has the fix for `transaction` (read in `1.0.0-rc.6`). Look there again for the text of the error before you drop the patch. Until then, an upgrade makes pnpm stop with `ERR_PNPM_UNUSED_PATCH`. Delete the patch and its line in `pnpm-workspace.yaml`, then run `packages/db/src/__tests__/client.test.ts`: when it is red, make the change again with `pnpm patch drizzle-orm`.
