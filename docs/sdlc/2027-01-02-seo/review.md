# Review: Được tìm thấy, và đẹp khi được gửi đi

Base: the branch `thong-ke`. R1 (full), `Snapshot: b5b66965`, split over two reviewers because the change is large: must 2, should 3, minor 4, all fixed.

Built by: three Opus agents after one shared step, as the plan says; the join, requirements 1 and 18 and the last measurement by the main agent.

## Proof

| Requirement            | Status | Evidence                                                                                                                                                                                                                                                                   |
| ---------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Main address        | PASS   | `curl` on the live site: the 83 addresses of the sitemap answer 200, each with its own address as canonical, and no page or photo has `X-Robots-Tag`. `http`, `www` and `demo` answer 301 to the same path, 15 of 15. Search, saved, login and the 404 page are `noindex`. |
| 2. Titles              | PASS   | The verifier read 71 addresses with `curl` as Googlebot, GPTBot, ClaudeBot, Facebook and Zalo: one title and description for each page, at most 60 characters for the samples. `seo.spec.ts` passes.                                                                       |
| 3. One address         | PASS   | Same run: no link without a colour filter carries `?mau=`; a product whose first colour is sold out links to the one that is sold. `home`, `catalogue` and `rooms` specs pass.                                                                                             |
| 4. Sitemap             | PASS   | Same run: 49 `lastmod`, and a save of one product changed only its line, `diff sm1.txt sm2.txt`.                                                                                                                                                                           |
| 5. IndexNow            | PASS   | The key file downloads from the live site; the request that the app builds, with the 83 addresses, got 202 from `api.indexnow.org`. `index-now.test.ts` passes: the right address, no draft, one that hangs, one that answers 500.                                         |
| 6. Share images        | PASS   | All 55 share images are 1200 × 630, 12 to 155 KB; looked at on the sheets `share-sheet-0.jpg` and `share-sheet-1.jpg`. `share-image.spec.ts` passes.                                                                                                                       |
| 7. Drawing is bounded  | PASS   | Built web with 384 MB, requests with `curl`: 50 for one image all 200, 50 different ones 5 times 200 and 45 times 503 with the home page still 200, memory 83 MB at most.                                                                                                  |
| 8. Icons               | PASS   | `curl` of each icon and the manifest: 200, right type and size. Picture `icons.png`: the K can be read at 16 px.                                                                                                                                                           |
| 9. Fact sentence       | PASS   | `product.spec.ts` passes without JavaScript; the verifier found the sentence in the HTML of `curl`, also for a sold-out product.                                                                                                                                           |
| 10. Text of a kind     | PASS   | `catalogue.spec.ts` passes; the verifier saw a sentence and a question for each kind, none for "Khác", a filtered list or page 2.                                                                                                                                          |
| 11. Links              | PASS   | `product.spec.ts` passes; the verifier went from a product and a kind to the article and from a product to its room, and found no empty heading.                                                                                                                           |
| 12. JSON-LD            | PASS   | `seo.spec.ts` passes; no sample value appears, and a real phone and address typed in the dashboard gave one `FurnitureStore` on `/ho-tro`.                                                                                                                                 |
| 13. Contents, tables   | PASS   | The verifier saw the contents, the heads of a table and its move sideways. The bar beside a table that fits is gone, red first in `articles.spec.ts`. The button and the pasting of tables are live; `posts.spec.ts` passes.                                               |
| 14. Writer and day     | PASS   | `articles.spec.ts` passes; the day of a change showed after a save and not after hiding. The image of `main` served 200 on the migrated database.                                                                                                                          |
| 15. CI guards the head | PASS   | On a copy, title, description, canonical or image taken out made 11 cases of `seo.spec.ts` fail, JSON-LD 9.                                                                                                                                                                |
| 16. Lighthouse in CI   | PASS   | `seo.spec.ts` with its 7 Lighthouse cases passed three times here and once for the verifier; a forced `noindex` turned it red, 69 points.                                                                                                                                  |
| 17. Speed              | PASS   | Lighthouse on the live site and in a container, both under [Speed](#speed): 97 to 99 on a phone, and 100 for accessibility, best practices and search.                                                                                                                     |
| 18. Owner's list       | PASS   | `docs/product/viec-cua-chu-shop.md`; `curl` of its four links answers 200.                                                                                                                                                                                                 |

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

On the live site, Lighthouse 13 mobile from the PC of the build, on 2027-01-02. CLS is 0 on all five:

| Page    | Score | LCP ms | TBT ms |
| ------- | ----- | ------ | ------ |
| Home    | 97    | 1810   | 130    |
| Sofa    | 98    | 1730   | 126    |
| Product | 98    | 1580   | 135    |
| Room    | 98    | 2245   | 101    |
| Help    | 99    | 1360   | 84     |

Home, sofa and help are the median of three; product and room of five with the GPU off. With it on, the room page read 72 and a TBT of 1,520 ms: the software GPU of headless Chrome, as above.

The 21 sample articles share 7 descriptions. That ends when the shop writes its own.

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
