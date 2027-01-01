# Review: `khep-ban-1`

Base: `262a89b`
Spec: `docs/sdlc/2027-01-01-khep-ban-1/spec.md`
Plan: `docs/sdlc/2027-01-01-khep-ban-1/plan.md`

## Proof

Round 1 of the verifier, on its own build, Chromium: 50 of 50 e2e tests of the seven files, 601 of `packages/db`, 47 of `lint-markup.test.ts`, then by hand.

| Requirement                           | Status                                    | Evidence                                                                                                                                                                                                                        |
| ------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Promises to visitors                | PASS                                      | Without JavaScript the home, kind and product pages show names and prices. `mau=den&gia=5-10` keeps 2 products after a reload, `?q=sofa&gia=9-20` after Back with "Từ 10.500.000 ₫". Draft and hidden products: 404 and "0 món" |
| 2 Promises to staff                   | PASS                                      | `-1` day refused at its field, `11` shown on the product and on `/ho-tro`. HEIC 422, a fake JPG 422, 26 MB 413, signed out 401. The sixth wrong password waits 15 minutes                                                       |
| 3 Price typed in the table            | PASS, then a Must of the reviewer → fixed | `s3-newer.png`, `s3-left.png`; the case of finding 1 is in `products.spec.ts`                                                                                                                                                   |
| 4 The newer version shows every field | FAIL → fixed                              | A replaced main photo read the same as before, 0 `img` (`s4-photo-swap.png`), and the save put the old one back                                                                                                                 |
| 5 Names of groups                     | FAIL → fixed                              | In "Sửa bảng giá" five fields all read "Giá gốc (đồng)", with no colour or size                                                                                                                                                 |
| 6 No own text in `packages/ui`        | PASS                                      | `label = "Close"` and "Đóng" in a copy: `markup(no-own-text)`; `tsc` refuses parts without their label                                                                                                                          |
| 7 Hidden draft                        | PASS                                      | "Đăng lên web" goes after hiding, and stays away after a reload (`s7.png`)                                                                                                                                                      |
| 8 New product while its page opens    | PASS                                      | 0 of 30 fields and buttons answer (`s8-opening.png`)                                                                                                                                                                            |
| 9 Spec of version one                 | PASS, then a stale line found → fixed     | `git ls-files` on the 9 files that the spec names: 9 found. Run on 2027-01-01 it first found 8; the spec still named `providers/local.server.ts`, gone since `2c42a06`                                                          |
| 10 "Cẩm nang"                         | PASS in round 2                           | `nav-1024-article.png`, `nav-390-drawer.png`: marked on the list, `?page=2` and an article; header 64 px high at 1024, 1100, 1280 and 1440 px                                                                                   |

Safe because: PASS. `weight.spec.ts`, bytes after gzip, limit 230,000: product 228,870, home 227,905, catalogue 227,796, search 226,905, room 225,615, saved 218,346, article 216,965, help 216,086, articles 207,085.

## Round 1: full

Snapshot: `762a4b0`

1. **Must. A typed price disappears unsaved when it equals the lowest new price** (`products-page.tsx`): fixed. What was typed counts as unsaved until it is saved, or is the price of every size. The test "a price typed in the table on an old version stays" types that price now.
2. **Should. The newer version hides a replaced photo** (`product-summary.tsx`): fixed with a small photo beside each line, there and in the same box of a post and of a room, which had the same fault.
3. **Minor. The page keeps the old row after "Xem bản mới"**: fixed, it keeps the new one.
4. **Minor. An emptied price field counts as a typed price**: fixed, no notice for a blank.
5. **Should. The room and help test copies `openShop`** (`ban-1-room-help.spec.ts`): fixed, it uses the helper and a port of `ports.ts`.

Verifier, requirement 5: fixed with a named `FieldSet` for each variant, colour, size, photo and spec.

Counts: must=1 should=2 minor=2

## Changed after round 1

The owner asked for the articles in the header and the drawer, with a more natural name. Pictures at 1440, 1280, 1024, 820, 390 and 320 px were looked at. The first try broke the header in two lines at 1280 and 1024; the search field is narrower there now, and the links stand closer under 1280. `shell.spec.ts` holds the one line.

## Round 2: scoped

Snapshot: `fe756b9`

The reviewer found all six points of round 1 closed. The verifier passed requirement 3 and 10 by hand and failed 4 and 5 again, on places that round 1 had not reached. The product page weighs 229,008 bytes of 230,000.

1. **Minor. A typed price cannot be dropped in a row whose sizes differ** (`products-page.tsx`): fixed with "Bỏ giá này" beside the field.
2. **Minor. A photo narrower than 400 px is blank in the history** (`photo-line.tsx`): fixed. An old version now comes with the size of its photos. The list and the form of rooms asked for a fixed width too, and no longer do.
3. **Minor. No test checks the names of a colour group or a variant group**: fixed in `groups.spec.ts`.
4. **Outside the scope. The old price typed again after a refusal is dropped with no message** (`products-page.tsx`): fixed, with a test that saves it and is refused again.
5. **FAIL of requirement 4. "Bản mới" of a post hides the focus of the cover, the address of a link, and the kind of a list; that of a room cuts its products at six and mixes the suggested ones in**: fixed. Bold, italic and the level of a heading show too. The box of a sale cut its products at eight and now names all.
6. **FAIL of requirement 5. The three forms of the settings have no name**: fixed.
7. Dashboard texts said "trang Bài viết" for the page that is now "Cẩm nang": fixed.

Counts: must=0 should=0 minor=3

## Round 3: scoped

Snapshot: `d8f14e2`

All six points closed, nothing new. The verifier was not sent a third time: requirements 4 and 5 rest on `posts.spec.ts`, `products.spec.ts`, `stale.spec.ts`, `groups.spec.ts` and the tests of the two summaries, 94 e2e tests passed with the other files of the changed pages, and on pictures of the box of a post and of a refused price.

Not checked: a real screen reader, a real phone.

Counts: must=0 should=0 minor=0
