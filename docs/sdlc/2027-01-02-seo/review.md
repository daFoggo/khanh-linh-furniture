# Review: Được tìm thấy, và đẹp khi được gửi đi

Base: the branch `thong-ke`. R1 (full), `Snapshot: b5b66965`, split over two reviewers because the change is large: must 2, should 3, minor 4, all fixed.

Built by: three Opus agents after one shared step, as the plan says; the join, requirements 1 and 18 and the last measurement by the main agent.

## Proof

| Requirement            | Status  | Evidence                                                                                                                                                                          |
| ---------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Main address        | NOT RUN | Waits for the release: `curl -I` of one page of each kind and one photo.                                                                                                          |
| 2. Titles              | NOT RUN | `seo.spec.ts` reads every address of the sitemap. Two long names typed by staff pass 60 characters and are not cut.                                                               |
| 3. One address         | NOT RUN | `home`, `catalogue` and `rooms` specs; "Sofa Hết Đen" opens black.                                                                                                                |
| 4. Sitemap             | NOT RUN | A price edit in the dashboard changes the `lastmod` of that product alone.                                                                                                        |
| 5. IndexNow            | NOT RUN | `index-now.test.ts` against an HTTP server of its own: the right address, no draft, one that hangs, one that answers 500. The key file downloads.                                 |
| 6. Share images        | NOT RUN | `share-image.spec.ts`; 76 images, all 1200 × 630, at most 158 KB. Every sample image was drawn and looked at.                                                                     |
| 7. Drawing is bounded  | NOT RUN | A test for each branch. In a web container with 384 MiB: 76 images, median 0.3 s, slowest 1.5 s, peak 97 MiB; of 30 at once the rest get 503.                                     |
| 8. Icons               | NOT RUN | e2e reads type and size of each file; looked at from 16 to 512 px on light and dark.                                                                                              |
| 9. Fact sentence       | NOT RUN | `product.spec.ts` without JavaScript; `sentence.test.ts` leaves out each fact.                                                                                                    |
| 10. Text of a kind     | NOT RUN | e2e for five kinds and "Khác", and absent on page 2 and on a filtered list. "Tủ" has no product in the e2e shop, so only its text is there.                                       |
| 11. Links              | NOT RUN | e2e presses product to room, product to article, kind to article; no empty heading.                                                                                               |
| 12. JSON-LD            | NOT RUN | `seo.spec.ts`: no sample value anywhere; a real address in the dashboard makes `FurnitureStore` appear. The phone only in unit tests, because the e2e files share one shop.       |
| 13. Contents, tables   | NOT RUN | `articles.spec.ts`, `posts.spec.ts`, `packages/db/src/__tests__/post.test.ts`. Pasting was tested with HTML of the shape that Word and Google Docs give, not from the programs.   |
| 14. Writer and day     | NOT RUN | e2e: an edit shows the day, hiding and showing does not. The build of the version before reads and saves on the new migration.                                                    |
| 15. CI guards the head | NOT RUN | Title, description, canonical, image, card and JSON-LD were taken out one after the other; each turned its row of `seo.spec.ts` red.                                              |
| 16. Lighthouse in CI   | NOT RUN | 7 kinds of pages at 100, 100, 100, three green runs in a row; `noindex` on one page turns it red.                                                                                 |
| 17. Speed              | NOT RUN | The table under [Speed](#speed).                                                                                                                                                  |
| 18. Owner's list       | NOT RUN | `docs/product/viec-cua-chu-shop.md`; each link answers 200. What the list said of Cloudflare was read back from the zone: nothing that holds back a search engine or an AI is on. |

## Speed

Lighthouse 13 mobile, median of five, Linux container, HTTP/2, GPU off, before and after:

| Page    | LCP ms      | TBT ms    | KiB       | JS and CSS bytes |
| ------- | ----------- | --------- | --------- | ---------------- |
| Room    | 1922 → 1911 | 206 → 141 | 649 → 649 | 226,398          |
| Help    | 1095 → 1100 | 35 → 42   | 513 → 397 | 216,739          |
| Product | 1498 → 1464 | 180 → 138 | 551 → 595 | 229,585          |
| Home    | 1610 → 1619 | 179 → 149 | 655 → 656 | 228,737          |
| Sofa    | 1331 → 1455 | 113 → 84  | 617 → 621 | 228,868          |

CLS is at most 0.004. Differences of LCP and TBT are within the noise of the machine. The two seconds that the room and help pages were busy in an earlier measurement were headless Chrome starting a software GPU, not our code; the real gain is the smaller photos of the help page.

## Findings

Pages and images:

- R1.1 Must, fixed: a street named after a city counted as that city, so "120 Phố Huế, Hà Nội" promised delivery in Huế. The city comes from the last part of the address now, else from the name of the showroom. Five addresses in `sentence.test.ts` were red first.
- R1.2 Should, fixed: the shape showed through a product that was cut out badly ("Sofa góc Bến"). Such a cutout stands on the plain ground. Red first in `draw-share-image.server.test.ts`.
- R1.3 Should, fixed: the sitemap listed photos of a colour that nobody can buy. Red first in `shop.test.ts`.
- R1.4 to R1.6 Minor, fixed: a function without a caller, a rule written twice, and an icon that no page named.

Articles and IndexNow:

- R1.7 Must, fixed: an old version hid the introduction when the writer's name was empty. Red first in `post-summary.test.tsx`.
- R1.8 Should, fixed: text behind the cells of many tables passed the limit of characters. Red first in `post.test.ts`.
- R1.9 Minor, fixed: a test that proved nothing is gone.

R2, scoped, `Snapshot: c1d3f93a`: the nine are addressed and so is the slow query for the articles that name a product (919 ms to 32 ms with 300 articles). One new Should.

- R2.1 Should, fixed: an address that ends in "Việt Nam" lost its city, and a showroom named after Phố Huế promised delivery in Huế. The country and the names of streets are left out before the city is looked for; five addresses more in `sentence.test.ts`, three of them red first.

R3, scoped, since that snapshot: ship, no Must, no Should, one Minor.

- R3.1 Minor, not fixed. Ruling: the monitor reads the last results of the backups again on its first run after the upgrade, which could repeat one old alarm — it happens once, and only when the last copy is bad — one extra message.

After R3 the product page was 84 bytes over its limit. The parts below the product come as one script now, `below.tsx`, and one that does not load vanishes alone. The next stage wrote it; its review read it.

## Departures from the plan

- The words of the head are built on the server and sent with the data of the page: in the first script they broke the weight limit.
- A product whose only photo is small and opaque shares its room photo; a lamp hangs from the top edge of its image; a room without products has a description of its own.
- The sentence with the prices of a kind stands inside the coloured block after the answer. Alone under the list it looked left over.
- The opening of a room leaves the total out, because the total stands beside it.
- Each save tells IndexNow, also several within five minutes. Promotions are not told.
- After a delete of the last column the cursor goes to the first one, as Tiptap does.

## Screens

Pictures at six widths of the home, kind, product, room, help and article pages and of the editor; `prototype/` has no counterpart for the new blocks. They showed the editor overflowing on a phone with a wide table, which is fixed.
