# Review: Kho ảnh trên Cloudflare R2

Base: `2ae688a`. Branch: `r2-photos`. Lane: **M, risky** (`packages/db/**`, `env.server.ts`). Spec: [spec.md](spec.md).

Built by a Claude agent, reviewed by `sdlc:reviewer` and `sdlc:verifier`, which built nothing. The main agent made the key and copied the photos.

Snapshot R1 (`mode: full`): `0cfaeef`.

## Proof

| Requirement                         | Status | Evidence                                                                                                                                                                                                     |
| ----------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. `PhotoStore`, safe names         | PASS   | The same tests run on both stores. Bad names gave `null` or `not a photo name`, with no request and no file.                                                                                                 |
| 2. SigV4 and headers                | PASS   | Both published examples of AWS are reproduced. A separate fake S3 recomputed every signature. The real bucket answered 200 and gives back `image/webp` and the immutable cache header.                       |
| 3. Failures are errors, never a 404 | PASS   | 403, 500, `NoSuchBucket`, no answer and a stalled body gave 500 without `Cache-Control`, after 10 s at most; a stuck write gave 503 after 120 s. No row was added, and the log held no key or signature.     |
| 4. Environment                      | PASS   | 15 settings on each app. Refused: nothing set, a part, `R2_ENDPOINT` alone, `http` to another host. R2 wins over `DATA_DIR`.                                                                                 |
| 5. Upload, cutout, import, `/anh`   | PASS   | The built apps did all four through R2. On the real bucket, home showed 26 of 26 photos and `/danh-muc` 35 of 35.                                                                                            |
| 6. Tests never reach R2             | PASS   | With fake keys and a counting server: 0 requests from the package tests and from `photos`, `cutout`, `home`, `rooms`, `help`.                                                                                |
| 7. No `sharp` in the web image      | PASS   | `tooling/check-image.sh` is OK for web, dashboard and photos. No new dependency.                                                                                                                             |
| 8. Photos copied, bucket private    | PASS   | 200 originals and 647 photos, 0 failed, read back byte for byte, twice. `r2.dev` is `enabled: false`, without a domain of its own. Unsigned reads are refused; the key gets 403 for lists and other buckets. |

One photo of 847 got no answer once in the second reading, then came back three times. That is one 500 for a visitor, which a reload mends; it is not stored by the browser.

## Findings

### R1: `Counts: must=0 should=0 minor=1`

- **Minor 1** (the log says only `fetch failed` when R2 cannot be reached): fixed, `photo-store.server.ts` adds the inner reason to the message. The test "a server that is gone is an error" failed first.

### After the red CI

`browsers (3)` was red on `apps/web/e2e/drawer.spec.ts` in WebKit, in code that this branch does not touch. On Linux with 2 processors the old test failed in 8 runs the same way: it collected the places of the drawer frame by frame, and saw no slide. The line that failed in CI, a last place 29 px before the end, is the same gap one frame later; that exact variant was not seen here. The new test puts the transition at its start and at a quarter and measures there: 24 of 24 passed in WebKit under the same load, 3 of 3 in Chromium.

### R2, scoped (`0cfaeef` to `debf990`): `Counts: must=0 should=0 minor=1`

- The red test: addressed. The reviewer ran the slide tests and "less motion" three times in both browsers on Windows, 18 of 18 passed. Without the slide in `drawer.tsx` both tests fail.
- **Minor 1** (the log says only `AggregateError` when R2 has several addresses and none answers): fixed, the message names each reason. The test "a server that is gone from localhost" failed first.

## Notes

- The verifier's upload left one test image in the bucket, `originals/fddd3542519c76d764eb5cfbe958adcb` and its two sizes. No database refers to it.
- Not checked: a cutout against the real bucket, and a write to another bucket with this key.

Counts: must=0 should=0 minor=0
