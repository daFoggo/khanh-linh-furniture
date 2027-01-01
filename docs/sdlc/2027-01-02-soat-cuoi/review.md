# Review: Last look over the whole repo

Base: the branch `seo`. Built by one Opus agent; the fixes after the review, the joins and the records by the main agent. This branch also carries the second release of the [search stage](../2027-01-02-seo/review.md): the table button of the editor.

## Proof

The verifier used a build of this branch with databases of its own.

| Requirement             | Status | Evidence                                                                                                                                                                                                      |
| ----------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Optional parts       | PASS   | `product.spec.ts` and `catalogue.spec.ts` pass with a script taken away; on pictures `s1-*.png` of the verifier name, price, colours and Zalo stay. `weight.spec.ts` passes.                                  |
| 2. Editor not loaded    | PASS   | Pictures `s2-missing.png` and `s2-saved.png` of the verifier: the notice, a draft that was saved, and the editor back after the reload. `posts.spec.ts` passes.                                               |
| 3. Sign-in from a /48   | PASS   | Requests over HTTP of the verifier: 59 wrong tries across one /48 and the right password still works, the 61st is refused in 51 ms, another /48 signs in, one line for the bot. `auth.server.test.ts` passes. |
| 4. 300 reports a day    | PASS   | The verifier sent 61 reports a minute: `web.log` and `dash.log` stopped at 300 lines each. `browser-errors.server.test.ts` passes.                                                                            |
| 5. Unknown photos       | PASS   | Built web, requests over HTTP: a real photo 200, a made-up id or width 404 though a file of that name lay in the store, and 200 with the database away. `serve-photo.server.test.ts` passes.                  |
| 6. Address of a room    | PASS   | The verifier renamed a room and restored its first version: the address stayed, 200, and the old one answers 404. `rooms.test.ts` passes.                                                                     |
| 7. Docs and CI          | PASS   | `docs-links.test.ts` and `ci-scope.test.ts`: 149 passed. The names of the CI jobs are unchanged.                                                                                                              |
| 8. Price drawer         | PASS   | `products.spec.ts` passes with a size that is gone and with sizes made anew, both red first. Picture `s8-drawer.png` of the verifier.                                                                         |
| 9. 5,000 products       | PASS   | `promotions.test.ts` passes: 5,000 products, then a sale with them is created, saved, restored and listed in 2.3 s.                                                                                           |
| 10. Too long            | PASS   | Pictures `s10-201.png` and `s10-0.png` of the verifier: "Dùng tối đa 200 ký tự" and "Hãy điền ô này". `draft.test.ts` passes.                                                                                 |
| 11. Unused texts        | PASS   | `messages.test.ts` passes; a search of the verifier over 1,084 keys found none unused.                                                                                                                        |
| 12. "Việt Nam"          | PASS   | `sentence.test.ts` passes, 14 cases; the verifier saw "ở Hà Nội và TP.HCM" with two such addresses.                                                                                                           |
| 13. Details of a server | PASS   | `git grep` over `docs/` finds none of the sentences; one more in the record of the security stage is gone. The older text stays in the history of git.                                                        |

## What ran

- `pnpm check`, `pnpm knip` and `pnpm test` exit 0. The first `pnpm test` had two timeouts in `apps/web` while the PC was busy; the second had none.
- E2e in Chromium, 24 files. First run: 256 passed, 2 failed. `weight.spec.ts` was over the limit, see below. `down.spec.ts` found the database still away after 5 seconds, once; it passed on the base and in the second run. After the last change of web: 10 files again, 117 passed.
- The images and the checks of `deploy/` did not run here: CI does.

## Departures

- The parts below the product come in one script, `below.tsx`, instead of three. They already waited for each other, and the base was over the limit: `weight.spec.ts` read 230,084 bytes for the product page on `2b0650ed` on this PC, and 229,918 now. So those parts vanish together. "Hỏi nhanh" vanishes alone.
- The list page catches the failure itself: a helper in a file of its own became one more script and added 191 bytes to each page.
- A known photo is also refused in a width that it was never stored in, because such a name read the store too.
- The reload in the editor's notice asks first when something is unsaved, as every reload there does.
- `.claude/sdlc.json` still asks before a production command of Vercel. It is a guard, so the builder left it to the owner of the settings.
- In the test "room refuses …" the case "slug-taken" of a restore is gone: a restore cannot change the address any more.

## Findings

R1, full, `Snapshot: f79246f8`, base `2b0650ed`: one Must, one Should, one Minor, all fixed.

- Must, the price drawer could end up without a row when every size was made anew, and "Lưu giá" did nothing: it shows the sizes of the newer version and keeps what was typed for those that stayed. Red first in `products.spec.ts`.
- Should, a part that did not load left no trace: all three places report it, and `product.spec.ts` waits for the report.
- Minor, `docs/operations.md` names the 300 reports a day.

The verifier of the search stage found a bar for moving down beside a table that fits. It is gone, red first in `articles.spec.ts`.

R2, full over this stage and the table button, `Snapshot: f60a9a15`, base `seo`: the three are addressed; one Should and one Minor in the pasting of tables, both fixed, red first in `posts.spec.ts`.

- Should, a pasted frame of one cell lost the headings, the list or the table inside it without a word: the frame goes first now. A table inside a cell of a real table is still taken apart, and the notice says so.
- Minor, a `div` in a cell gave an empty line above and below its text: it becomes a paragraph.

R3, scoped, `Snapshot: a0da8bfb`: ship, no Must, no Should, no Minor.

Live since 05:11 on 2027-01-02: the 83 addresses of the sitemap answer 200, a known photo 200 and the same name with other digits 404, and the image of a product for sharing `MISS`, then `HIT`.
