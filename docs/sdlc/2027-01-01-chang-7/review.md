# Review: `chang-7`

Base: `cc71010`
Spec: `docs/sdlc/2027-01-01-chang-7/spec.md`
Plan: `docs/sdlc/2027-01-01-chang-7/plan.md`

## Proof

Round 1 of the verifier, on its own build, Chromium. Rows with "fixed" failed first and were run again in round 2.

| Requirement                     | Status                 | Evidence                                                                                                                                                                                                                                           |
| ------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Table `post`                  | PASS                   | Clearing the cover of a published post in SQL: `violates check constraint "post_published_has_cover"`. `updated_at` stays through hide and show and moves on restore. The migrate test runs it twice                                               |
| 2 Content                       | PASS                   | A paste of Word HTML with deep lists, a table, photos, `iframe` and `script` was saved with lists of 3 levels and notices for the rest. 501 blocks, 101,199 characters and 61 cards each gave a notice. A save rewritten on the way was refused    |
| 3 Links                         | PASS                   | `javascript:`, `data:`, `http:`, `//host`, `/\host`, spaces, a tab, `vbscript:` and `/..//host` refused in the dialog and by the server; `tel:`, `mailto:`, `https:` and a path of the site accepted                                               |
| 4 Write, publish, hide, restore | PASS                   | `posts.spec.ts` and `posts.test.ts`: all passed, and by hand in Chromium. Two browsers: "Người khác vừa sửa mục này." with the text kept. Restoring a version without a cover onto a published post was refused; restoring a restore worked        |
| 5 Dashboard                     | PASS                   | Arrow keys walk the 7 formatting buttons, leaving unsaved asks, a save without a cookie goes to `/login` and writes nothing                                                                                                                        |
| 6 Guest pages                   | PASS                   | 12 and 2 posts on two pages, `?trang=99` gives the last, drafts, hidden and missing posts give the same 404, the article is whole without JavaScript                                                                                               |
| 7 Product cards                 | PASS                   | `posts.spec.ts` and `articles.spec.ts`: all passed, and by hand with SQL changes. A new price, a sale of 10%, "Tạm hết" and a new photo showed on reload; a hidden product left and the text stayed                                                |
| 8 Search engines                | PASS                   | Title, description, `og:image`, canonical, `Article` JSON-LD and the sitemap read from the HTML                                                                                                                                                    |
| 9 Weight                        | PASS                   | No `tiptap` or `prosemirror` in the build of `apps/web`; `weight.spec.ts` under 230,000 bytes                                                                                                                                                      |
| 10 Widths                       | PASS                   | `findTooWide` of `articles.spec.ts` and `posts.spec.ts` returned `[]`; pictures `article-1440.png`, `article-390.png`, `dash-editor-390.png`. No sideways scroll at 320 px on the article, the list and the editor                                 |
| 11 Shared edges                 | FAIL → fixed           | A square photo in the text stood 112 px inside the column on a grey tile, and the test measured the tile. The photo fills the column now, and the test measures the picture too; it failed first                                                   |
| 12 Zalo                         | PASS                   | `shell.spec.ts`: passed; picture `sheet-phone.png`. 44 px link in the header at 390 and 320 px, the logo of Zalo on every button                                                                                                                   |
| 13 Faults of the looks          | NOT RUN → FAIL → fixed | No record stood here in round 1. In round 2, 16 of the 17 passed in the running app (pictures `%TEMP%\kl-audit\verify-11-13`), and fault 9 came back beside a price with "Từ"; `home.spec.ts` measures it now and was red first (464, 490, 490 px) |

"Safe because", both lines: PASS. `<img src=x onerror=…>` in a text showed as text, a `javascript:` link forced into the database gave the error page, and six old rows of `revision` stayed valid.

## Screens

Pictures: guest pages `%TEMP%\kl-audit\` (`full` before, `after\full` after, 14 pages at 6 widths), dashboard `%TEMP%\claude\s\chang-7-dashboard\` and `chang-7-list\`.

| Page                                                | Who opens it and why                               | Beside what                                                                                | Differences kept, and why                                                      |
| --------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `apps/web/src/routes/_shop/bai-viet.index.tsx`      | A visitor looks for advice before buying           | `prototype/` has no such page; beside `/danh-muc` for the grid, the heading and the pages  | None                                                                           |
| `apps/web/src/routes/_shop/bai-viet.$slug.tsx`      | A visitor reads one article and opens its products | Beside the product page for type, tiles and corners, at 1920, 1440, 1280, 768, 390 and 320 | The column is 896 px and not the whole window: a line stays near 70 characters |
| `apps/dashboard/src/routes/_authed/posts.index.tsx` | Staff find a post by title or state                | The list of products                                                                       | No bulk edit: a shop has few articles                                          |
| `apps/dashboard/src/routes/_authed/posts.new.tsx`   | Staff write a post                                 | The form of a product                                                                      | The toolbar stays in view, a product form has none                             |
| `apps/dashboard/src/routes/_authed/posts.$id.tsx`   | Staff change, publish or restore a post            | The form of a product                                                                      | The same                                                                       |

Faults found by looking at every guest page whole, and fixed:

1. 320, product: the price of the bottom bar broke inside the number.
2. 320 and 390, room: the fixed foot hid the items.
3. 320: the header had no cart.
4. 320 and 768, tiles: the heart and the plus covered the furniture.
5. 768, filters: the word "Giá" broke in two and the fourth price stood alone.
6. 320, search box: the arrow of a result fell to its own line.
7. 768, quick view: the window touched both edges.
8. 320 to 768, tiles: prices of a row did not line up beside a sale.
9. 320 to 1280, home: one tile stood 20 px higher.
10. 320 and 390, "Mua theo phòng": the label covered the photo.
11. 320 and 768, rooms: names broke in two lines beside empty space.
12. From 1280, search: the box in the header looked focused.
13. 1280, filters: the order stood alone in a second row.
14. Materials: the name covered the swatch.
15. 320 and 390, nothing found: the examples stood left under centred words.
16. 404: the message sat low.
17. Two ways to write a date.

One is left for the shop: "Bản mẫu, phải thay trước khi mở web." on `/ho-tro` is sample text, replaced in the settings before launch.

## Round 1: full

Snapshot: `ee19054`

Counts: must=1 should=2 minor=3

- **Must 1**: words typed in the editor during the first save were lost, because Tiptap reads `editable` only at the start. Fixed: the writing area is `inert` while a save runs. Test: `posts.spec.ts`, "nothing can be typed while a new post is being saved", red first.
- **Should 2**: the form refused a post of photos alone that the server accepts. Fixed: both use `hasContent` of `packages/db/src/post.ts`. Test: "a post of photos alone is published from its form", red first.
- **Should 3**: a line break in the summary was called too long. Fixed: it becomes a space. Same test.
- **Minor 4**: a hidden draft offered "Đăng lên web". Fixed, with a test that was red first. The same button of a product is fixed in the branch that closes version one, whose form that branch already changes.
- **Minor 5**: the home page of the dashboard did not name the articles. Fixed.
- **Minor 6**: three tables of upload errors. Fixed: one in `apps/dashboard/src/lib/upload-photo.ts`. Ruling: the two requests in the product screens stay, because they also read the box of a cutout and can be stopped, which the shared one does not do; cost if wrong: a change of the upload answer is made in three places.
- **Verifier**: requirement 11, above. The e2e test of long words left its post behind, because the title changed the address; it now keeps the tag. The hint of the search box in the dashboard was cut at 320 px and is shorter now.

## Round 2: scoped

Snapshot: `d2dbd1f`

Counts: must=1 should=0 minor=0

- **Must 1, still open in one window**: after the post was created and before its page opened, the form was free again, so words and a second save were possible. Fixed: the form stays locked until the page changes. Test: "nothing can be typed from the first save of a post until its own page opens" holds both answers; red first. The form of a product has the same fault, and is fixed in the branch that closes version one.
- The other findings are closed.
- **Verifier**: requirement 11 PASS: square, 3:5, 16:9, 10:3 and 400 px photos measured at six widths, 0 px from both edges (`%TEMP%\kl-audit\after\article-photos-1440.png`). Requirement 13: fault 9, above. At 320 px the name "Phòng khách" on the home page broke in two lines; its letters are smaller there now.

## Round 3: scoped, the last

Snapshot: `18f2f32`

Counts: must=0 should=2 minor=0

- **Must 1**: closed.
- **Should 1**: after Back from a new post that was still opening, the form stayed locked for good, because the promise of an interrupted navigation resolves. Fixed: "Bỏ" in the question frees the form. Test: "Back from a new post that is still opening gives the form back".
- **Should 2**: "Phòng khách" still broke at 320 px, for 0.3 px. Fixed: a smaller gap between the columns there. Test: `home.spec.ts`, "the name of the chosen room stays on one line on the narrowest phone".

Both were fixed after the last round and proved by their tests, so no reviewer has read these few lines. The whole e2e suite (438 tests, Chromium) then showed two more faults, both of this pass: the new test of the prices measured during an animation, and the ninth row of the dashboard home made it higher than one view at 1280 px. The list stands in two columns on a computer now (`%TEMP%\kl-audit\after\dash-home-1280.png`); `home.spec.ts` and `layout.spec.ts` pass.

Builders: Claude Opus 5.6 and Gemini (Neon). Reviewer and verifier: the agents of the plugin, which built nothing.

Not checked: pasting from a real Word window, a real phone, a screen reader, articles in WebKit.
