# Review: Last look over the whole repo

Base: the branch `seo` at `2b0650ed`. The main agent sends the review; this file holds what the builder ran.

## Proof

Red first means that the test was seen failing on the code of `2b0650ed`.

| Requirement             | Status  | Evidence                                                                                                                                                                                                                                                       |
| ----------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Optional parts       | NOT RUN | `product.spec.ts` aborts the script of the parts below the product and the one of "Hỏi nhanh": price, choices and Zalo stay. Red first, when the parts still had three scripts. `catalogue.spec.ts` does it for the text of a kind; that one was not seen red. |
| 2. Editor not loaded    | NOT RUN | `posts.spec.ts`: the notice, a reload that is refused keeps the title, the draft is saved, and after the reload the editor is there. Looked at in 1440 and 390 px.                                                                                             |
| 3. Sign-in from a /48   | NOT RUN | `auth.server.test.ts`: 59 blocks and a right password pass, the 60th wrong one says "blocked" once, the 61st asks no database, the next /48 still signs in. Red with the new counter switched off.                                                             |
| 4. 300 reports a day    | NOT RUN | `browser-errors.server.test.ts`. Red first.                                                                                                                                                                                                                    |
| 5. Unknown photos       | NOT RUN | `serve-photo.server.test.ts`: no read of the store, and the photo comes when the lookup fails. Red first. `photos.test.ts`: id and width.                                                                                                                      |
| 6. Address of a room    | NOT RUN | `rooms.test.ts`. Red first.                                                                                                                                                                                                                                    |
| 7. Docs and CI          | NOT RUN | `docs-links.test.ts` and `ci-scope.test.ts` pass. The step that built web for Vercel is gone; the e2e tests open the dashboard through web.                                                                                                                    |
| 8. Price drawer         | NOT RUN | `products.spec.ts`. Red first.                                                                                                                                                                                                                                 |
| 9. 5,000 products       | NOT RUN | `promotions.test.ts` adds 5,000 products, then creates, saves, restores and lists the sale: 2.3 s together on a busy PC. The ids are about 30 KB; the body of a request may have 2 MB.                                                                         |
| 10. Too long            | NOT RUN | `draft.test.ts`, for an empty text, 201 characters and a control character. Red first. The same helper serves the specs, colours, sizes and photos.                                                                                                            |
| 11. Unused texts        | NOT RUN | `messages.test.ts` found the four that the audit named, and no other. They are gone.                                                                                                                                                                           |
| 12. "Việt Nam"          | NOT RUN | `sentence.test.ts`. Red first.                                                                                                                                                                                                                                 |
| 13. Details of a server | NOT RUN | `git grep` over `docs/` for the words of the three sentences; one more was in `2027-01-01-ganh-tai/spec.md`. The older text stays in the history of git.                                                                                                       |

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
