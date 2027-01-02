# Review: Giới hạn thân yêu cầu tính cả số mảnh

Base: `6b834f7e`. Lane M, risky (`packages/core`). Built by the main agent.

Snapshot: 59c016e05ff48007955a6e5cdde702a3fef505e1

Counts: must=0 should=0 minor=0

## Proof

The verifier used two builds of web with a heap of 200 MB, one with the change and one without, and wrote each byte to the socket on its own.

| Requirement             | Status | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Too many pieces      | PASS   | `read-body.server.test.ts`, red on the old code. Built web, one connection: 8,000 pieces pass the reader, 12,000 get 413, and the next request is answered.                                                                                                                                                                                                                                                                       |
| 2. Exactly the limit    | PASS   | `read-body.server.test.ts`. Built web: 2 MB in pieces of 256 bytes is not refused, 256 bytes more get 413.                                                                                                                                                                                                                                                                                                                        |
| 3. The process survives | PASS   | Old build, 1,900,000 bytes: out of memory after about 988,000, exit 134. New build: 1,500,000 bytes get 413 after 27 s; a sender that stops gets 408 at 30 s; one that is still writing at 30 s sees its connection closed without an answer. `/api/health` gives 200 after each of them.                                                                                                                                         |
| 4. Normal bodies        | PASS   | Built web: 1,900,000 bytes in blocks of 1,400 get 403 for the missing Origin, which comes after the reader, and not 413. `photo-upload.server.test.ts`, `cutout.server.test.ts`, `receive-visit.server.test.ts` and `browser-errors.server.test.ts` pass; `photos.spec.ts`, `posts.spec.ts`, `cutout.spec.ts` and `visits.spec.ts` are among the 106 e2e tests that passed. A photo of 25 MB was not sent to a running dashboard. |

`readBody` alone, heap 200 MB: 1,900,000 pieces of one byte ended Node with code 134; now `too_large`, 114 MB in use. Pieces of 255 and 1,400 bytes are read whole. At the photo limit with a heap of 256 MB, 25 MB in pieces of 256 bytes is read with 224 MB in use.

## Rounds

- Before R1 the first version counted each piece as at least 256 bytes. The fresh read of the spec showed that it refused a body of exactly the limit; bytes and pieces are now counted apart.
- R1, full: no findings. Verdict: ship. The reviewer also ran six bodies of 97,000 pieces at once at the photo limit: about 285 MB in use.

## What ran

`pnpm check`, `pnpm knip` and `pnpm test` exit 0. E2e in Chromium, 8 files that send bodies: 106 passed.

## Not proven here

- Many requests at once still add up in memory, as before.

## After the release

Release `6791920a` on the live site, through the tunnel: a body of 2,000,000 bytes over HTTP/1.1 got 403 for the missing Origin, so it passed the reader; 2,200,000 bytes got 413. `/api/health` answered 200.
