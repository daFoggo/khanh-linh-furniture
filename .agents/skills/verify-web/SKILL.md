---
name: verify-web
description: Checks a change in the running web app, the way a user meets it. Use after changing a page, a route, a server function or sign-in in an app, when asked to run, open or screenshot the app, and when verifying a spec.
---

# Verify the web app

A passing test suite does not show that the page works. Open what you changed, use it, then report what you saw.

## Launch

1. Check whether the app already runs: `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`. Reuse it on 200, and leave it running.
2. Otherwise start `pnpm dev`. It needs `apps/web/.env.local`; if that is missing, copy `.env.example`. Do not print or overwrite an existing one.
3. The database must run and have an owner: [start it](../../../docs/database.md#start). `create-owner` prints a password.

A 500 on every page means a missing variable. The server log names it.

## Drive

Use the browser tools you have, or write a Playwright test in `apps/web/e2e` when the check is worth keeping. Wait for a visible state, never for a fixed time.

For each page you changed:

1. Load the URL directly, so the server renders it. Then reach it by a link, so the client does.
2. Do what the user does, including one wrong input.
3. Read the browser console and the server log. Both must be free of errors.
4. For personal data, repeat as a second user and confirm that nothing of the first is left.

## Feature map

Update a row when a change adds or alters a feature.

| Feature | Where | What to check |
| --- | --- | --- |
| Shop frame | `/`, `/danh-muc` | desktop header uses `NavigationMenu` with 0px shift on hover, tinted wider `Zalo` pill, saved heart, cart trigger, and search; below 1024 px a round Zalo button stands beside the search, and a left hamburger `IconMenu2` opens a floating bottom drawer (or no-JS `NavPanel`); a changed address in the settings shows in the footer, an empty one leaves no line; no sign-in button |
| Home | `/` | hero scene product + 3 tiles of other kinds not repeated in best sellers, kind shapes, best sellers, sale block on butter, room stage switching without JavaScript (`?phong=`), and "Trước khi bạn mua"; an empty block disappears with its heading |
| Catalogue | `/danh-muc`, `/danh-muc/sofa`, `/danh-muc/ban-chay`, `/danh-muc/dang-giam` | color, price, order and page are in the address, Back returns to them; the card shows the price of the color that is filtered; a choice that leads to nothing is locked; below 1024 px the filters are in a drawer; all of it works without JavaScript |
| Product & Quick View | `/san-pham/<slug>`, card photo click | colour and size update price, photo, stock, dimensions and URL; unavailable pair is locked with reason; "Hỏi qua Zalo" copies details and opens Zalo (fallback shows code if clipboard blocked); 2-layer "Thêm vào giỏ" sits beside it and keeps "+"; sticky ask bar on phone; Quick View opens the card's shown colour; related goods and "Trước khi bạn mua" below; draft/hidden returns 404 |
| Rooms | `/theo-phong`, `/theo-phong/<slug>` | room photo and item list with total of available goods ("Từ" when multi-price; sold-out excluded from total), "Hỏi cả N món qua Zalo" alongside "Thêm cả N món vào giỏ" (hidden goods omitted), more suggestions below; hidden room returns 404 |
| Help | `/ho-tro` | delivery, warranty (3 material photos), returns, FAQs (first open, works without JS), showrooms with open/closed/holiday state, seller legal info; all numbers and `{mark}` placeholders follow settings |
| Search | the magnifier, `Ctrl+K`, `/tim-kiem?q=` | `<Kbd>` shortcut hint opens `Command` dialog (guarded in inputs and open drawers); six products while typing, ArrowDown/ArrowUp + Enter navigate, "Xem tất cả" opens all results; "sofa dưới 10 triệu" and words without marks find goods; nothing found leads to examples and best sellers |
| Articles | `/bai-viet`, `/bai-viet/<slug>` | newest first, 12 on a page, Back returns to the page and place, `?trang=99` goes to the last; title, cover, text, photos and products share both edges at every width; product cards show the price of the moment and hidden goods leave; a draft or hidden article is a 404; works without JavaScript |
| Cart | header bag icon, card `+`, product/room add buttons | client-side Cart-to-Zalo floating drawer backed by `localStorage` and live Postgres prices (`listCartProducts`), wavy free-shipping progress bar straightening when reached, quantity steppers, remove with Undo toast, reload/cross-tab sync, reduced-motion auto-reset on "Đã thêm", and one-click copy+open Zalo |
| Saved products | a heart on a card, `/da-luu` | the header counts them; the color that was shown is kept; "Hoàn tác" puts one back in its place; another tab follows; a hidden product leaves the list and comes back with the shop |
| Old address | `/vi/login?redirect=/dashboard`, `/dashboard/vi/faqs` | status 308 to the same address without `/vi`, query kept; `/vi//evil.example` stays on the site |
| Search engines | `/`, `/sitemap.xml`, `/robots.txt` | canonical and the sitemap use `APP_URL`; `/login` is `noindex` |
| Not found | any unknown URL | status 404, heading "Không tìm thấy trang", link home, inside the header and the footer |
| Sign-in | `/login` | a wrong password, an unknown email and a locked account show one message; the sixth try in 15 minutes says to wait |
| Protected page | `/dashboard/password` | a guest goes to `/login` and comes back after the sign-in |
| Overview | `/dashboard`, needs `DASHBOARD_ORIGIN` | a greeting by name; an owner has a way to Accounts, staff have none |
| Statistics | `/dashboard/stats`, `?range=today\|month\|year` as staff | open web in a window where nobody is signed in, look at a product and press Zalo: after a reload "Hôm nay" has one visitor, the product, and all three steps; the chart says what the pointer is on, "Xem bảng số" gives the same as a table; "đang xem" counts again every 30 seconds; offline, another range leaves the old one on the page with "Thử lại" |
| Accounts | `/dashboard/accounts` as an owner | add, edit, lock, unlock, reset; a taken email shows an error at the field; your own row only offers Edit; the last owner cannot be demoted |
| Questions | `/dashboard/faqs` as staff | add, edit, hide, show again, move up and down; an unknown mark such as `{cọc}` is refused at the field; two windows on one question: the second save keeps the text and offers the new version; History restores an old version, and restores back; Back, a reload and an ended session keep what was typed |
| Products | `/dashboard/products`, `/dashboard/products/new`, `/dashboard/products/$id` as staff | search by accentless `đ`/`Đ`, `KL-0001`, or numeric id (`?q=55`, `?q=%00`), filter by category/status, reload and Back keep URL; inline single-price and multi-price drawer updates reflect on `/san-pham/<slug>`; simple 1-size draft and 6-photo/2-colour/2-size matrix publish; raw binary upload rejects HEIC and opaque-main publish while keeping typed text on `401`; hide/show toggles 404/200; two-browser stale conflict preserves edits on inline price, drawer, and form with `Xem bản mới`; dirty history restore asks before overwriting |
| Cutout | `Tách nền` button inside product photo editor, `POST /dashboard/api/photo-cutout` | unauthenticated `POST` returns `401`; upload opaque room photo, open cutout drawer, drag/nudge `CropFrame` with pointer or arrow keys, run cutout to preview on real `bg-tone` `<Cutout>` surface; `Làm lại` keeps crop without changing draft; cancel asks discard and leaves original photo untouched; `Dùng ảnh này` swaps that row, sets `Đã tách nền` badge and `box`, renders `<Cutout>` on storefront after publish; pre-cutout transparent PNG upload auto-computes `box`, opaque upload inside drawer is rejected without wiping Step 2 preview |
| Promotions | `/dashboard/promotions` as staff | create a percent discount (`1..90`) selecting 12+ products with search/select-filtered; Vietnam timezone status (`Đang chạy`/`Sắp chạy`/`Hết hạn`/`Đã ẩn`); discounted prices show on `/danh-muc/dang-giam` and `/san-pham/<slug>`; hiding stops discount immediately; history & restore keep product IDs |
| Rooms admin | `/dashboard/rooms` as staff | upload room photo via raw binary `POST /dashboard/api/photos`, set `alt` and `focusX`/`focusY`, reorder products with `Có trong ảnh` / `Gợi ý thêm`; reflects on `/theo-phong/<slug>`; hiding returns `404`; history shows photo dimensions (`width × height px`); edit slug warns about old URL |
| Articles admin | `/dashboard/posts`, `/dashboard/posts/new`, `/dashboard/posts/$id` as staff | 24 on a page, accentless search by title (`?q=55`, `?q=%00`) and the state filter stay in the URL on reload and Back, `?page=99` shows the last page; write with the toolbar or the keyboard, paste from Word, insert a photo and a product; a bad link is refused and the text stays; publishing asks for a cover, a summary and text; the address is fixed after the first publishing; leaving with unsaved text asks; a stale save keeps what was typed; hide, show again, history and restore |
| Showrooms | `/dashboard/showrooms` as staff | add, edit, reorder, hide, show again, history & restore; hidden showroom disappears from `/ho-tro`, `/`, and `/san-pham/<slug>` |
| Settings | `/dashboard/settings` as owner (`403` for staff, hidden from staff menu) | 3 independent cards (`policy`, `seller`, `legal`) with `aria-invalid`, independent history & restore, real calendar-date `holidays` and `opensAt < closesAt` checks; changing `returnDays` updates `/san-pham/<slug>` and `/ho-tro`; stale `409` preserves typed input and shows `StaleNotice` + `Bản mới` |
| Accounts as staff | `/dashboard/accounts` | not in the sidebar, status 403, a way home |
| Password | `/dashboard/password` | a wrong current password shows an error at its field; after a change this browser stays signed in, another one does not |
| Locked while working | lock a person who has a page open | the next click goes to `/login`, which says that the session has ended |
| Database down | `docker compose stop postgres`, then open `/` and `/dashboard` | `/` answers 503 "Web đang tạm nghỉ", `/login` opens; the dashboard answers 503 "Dịch vụ tạm thời không hoạt động"; both work and you are still signed in once it is back |
| Shop not open | a database without settings | `/` answers 503 "Shop chưa mở web"; `/login` and the dashboard open |
| Sidebar | any dashboard page | folding survives a reload; a drawer from the left below 768 px, and in wider windows when the text of the browser is larger; the account menu has the way to web and sign-out |
| Shared sign-in | `/dashboard/password` | signing out on the dashboard ends the sign-in on web too: `/login` shows its form again |
| Second tab | sign in as someone else in another tab, then return to the first | the first shows the new person and nothing of the previous one, unsaved text included |
| Unknown address | `/dashboard/nope` | signed in, a 404 inside the menu; a guest gets a plain 404 |
| No connection | go offline, open a page you have not opened yet from the sidebar | "Không kết nối được với dịch vụ" has the focus and is the title of the tab; "Thử lại" recovers |
| Failed write | offline, change your password | the message stands at the form, the text stays, no toast says that it worked |
| Health | `/api/health` | 200, `{"ok":true}` |
| Malformed URL | `/%`, a production build only | status 400, "Địa chỉ trang không hợp lệ" |

## Report

Give each check as PASS, FAIL or NOT RUN, with the URL and what you saw. Attach a screenshot when the look changed. Stop only the processes you started.
