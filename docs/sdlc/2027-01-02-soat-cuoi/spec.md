# Spec: Last look over the whole repo

Status: lane M. Source: the owner in chat on 2027-01-02, and two audits of the whole repo on that day. Record: [review](review.md).

## Intent

The owner asked on 2027-01-02 for everything to be finished, with nothing left over. The brief of this stage passes that on without the exact words, so there is no quote here.

Two audits found faults that version one and the later stages left behind. This stage fixes them with the smallest change each, and removes what nobody uses.

Out of scope: `packages/db/src/links.server.ts` and `shop-speed.test.ts`, which change in `seo`; the limit of 230,000 bytes for a page.

## Requirements

1. A part below the product or the list that does not load takes nothing else with it: name, price, choices and the Zalo button stay. Proved by: `product.spec.ts` and `catalogue.spec.ts`, which abort each script; `weight.spec.ts` stays under its limit.
2. An editor of an article that does not load says so and offers a reload. What is typed in the other fields stays, and can be saved first. Proved by: `posts.spec.ts`.
3. 60 wrong sign-ins in 15 minutes from one IPv6 /48 block it before any password is hashed. The limit of 20 for each address stays, a right password takes no place, and the bot hears of a full limit once. Proved by: `auth.server.test.ts`.
4. Each process writes at most 300 browser errors a day, beside the 60 a minute. Proved by: `browser-errors.server.test.ts`.
5. A photo name whose id or width is not in the table `photo` is a 404 without a read of the store. When the table cannot be read, the store is asked as before. Proved by: `serve-photo.server.test.ts`, `photos.test.ts`, `photos.spec.ts`, `share-image.spec.ts`.
6. Restoring a room keeps the address that it has now, as for a product and an article. Proved by: `rooms.test.ts`.
7. The docs say what the code does: toasts of web, the limit of 230,000 bytes, no Vercel. CI keeps its job names and every other check. Proved by: `docs-links.test.ts`, `ci-scope.test.ts`.
8. After "Xem bản mới" the price drawer holds no size that is gone, and what was typed for the others stays. Proved by: `products.spec.ts`.
9. A sale holds 5,000 products. Proved by: `promotions.test.ts`, which saves and restores one.
10. A text that is too long is called too long, not empty. Proved by: `draft.test.ts`.
11. No text in `messages/vi.json` is unused. Proved by: `tooling/__tests__/messages.test.ts`.
12. An address that ends in "Việt Nam" names its city. Proved by: `sentence.test.ts`.
13. The docs do not describe how somebody gets into the server beyond what [the guide](../../deploy.md) needs. Proved by: reading the diff and a search of `docs/`.

## Safe because

- Every stored file has a width from `photoWidths` of its row: `storePhoto` writes both from the same number, and the known widths are in `photos.test.ts`.
- A restore cannot put back an older address of a room: the address is read first, and the save is refused when the version changed since.

## Areas of concern

- A provider that gives one /48 to many customers lets them block each other for 15 minutes after 60 wrong tries.
- With the database away, each photo waits for the lookup to fail, at most 5 seconds for a connection or 11 for an answer, before it comes. Photos that the browser or Cloudflare holds do not ask.
